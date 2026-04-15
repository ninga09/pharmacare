import React, { useState, useEffect, useRef } from 'react';
import {
    Settings, Shield, Users, CreditCard, Trash2, Save, MapPin,
    Phone, Mail, Globe, Clock, ShieldCheck, CheckCircle2, ChevronRight, Loader2,
    Plus, Edit2, UserPlus, UserCircle, Image as ImageIcon, Crop, Camera,
    Minus, Search, RefreshCcw, Maximize, ZoomIn, ZoomOut, Info, LayoutDashboard,
    Calendar, Users as UsersIcon, Clock as ClockIcon, CreditCard as CreditCardIcon, FileText,
    Stethoscope, BarChart, DollarSign, ShieldCheck as ShieldCheckIcon, Save as SaveIcon,
    Headphones as SupportIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

import Cropper from 'react-easy-crop';
import { getCroppedImg } from '@/lib/cropUtils';

const PERMISSION_PAGES = [
    { key: 'can_access_dashboard', label: 'Dashboard', icon: LayoutDashboard, desc: 'Home page with statistics' },
    { key: 'can_access_patients', label: 'Patients', icon: UsersIcon, desc: 'Patient management' },
    { key: 'can_access_patient_details', label: 'Patient', icon: UserCircle, desc: 'Patient consultation' },
    { key: 'can_access_appointments', label: 'Appointments', icon: Calendar, desc: 'Appointment management' },
    { key: 'can_access_waiting_room', label: 'Waiting Room', icon: Clock, desc: 'Waiting room management' },
    { key: 'can_access_invoices', label: 'Invoices', icon: FileText, desc: 'Invoice management' },
    { key: 'can_access_payments', label: 'Payments', icon: CreditCardIcon, desc: 'Payment management' },
    { key: 'can_access_treatments', label: 'Treatment catalog', icon: Stethoscope, desc: 'Catalog of treatments and procedures' },
    { key: 'can_access_statistics', label: 'Statistics', icon: BarChart, desc: 'Statistics and reports' },
    { key: 'can_access_finances', label: 'Finances', icon: DollarSign, desc: 'Financial management' },
    { key: 'can_access_kra', label: 'eTIMS / KRA', icon: ShieldCheckIcon, desc: 'Tax compliance management' },
    { key: 'can_access_settings', label: 'Settings', icon: Settings, desc: 'General settings' },
    { key: 'can_access_backup', label: 'Backup', icon: SaveIcon, desc: 'Data backup and restore' },
    { key: 'can_access_support', label: 'Support', icon: SupportIcon, desc: 'Technical support and help' },
];

const SettingsPage = () => {
    const [activeTab, setActiveTab] = useState('General');
    const queryClient = useQueryClient();

    const [logoToCrop, setLogoToCrop] = useState<string | null>(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
    const [isCropDialogOpen, setIsCropDialogOpen] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Roles and Permissions State
    const [expandedRole, setExpandedRole] = useState<number | null>(null);
    const [isNewRoleDialogOpen, setIsNewRoleDialogOpen] = useState(false);
    const [newRoleForm, setNewRoleForm] = useState({ name: '', is_admin: false });

    const { data: roles = [], isLoading: rolesLoading } = useQuery({
        queryKey: ['roles-list'],
        queryFn: async () => (await api.get('core/roles/')).data,
    });

    const updateRoleMutation = useMutation({
        mutationFn: (role: any) => api.patch(`core/roles/${role.id}/`, role),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['roles-list'] });
            toast.success("Role permissions updated");
        },
        onError: () => toast.error("Failed to update role")
    });

    const deleteRoleMutation = useMutation({
        mutationFn: (id: number) => api.delete(`core/roles/${id}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['roles-list'] });
            toast.success("Role deleted");
        },
        onError: () => toast.error("Failed to delete role")
    });

    const createRoleMutation = useMutation({
        mutationFn: (data: any) => api.post(`core/roles/`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['roles-list'] });
            setIsNewRoleDialogOpen(false);
            setNewRoleForm({ name: '', is_admin: false });
            toast.success("Role created successfully");
        },
        onError: () => toast.error("Failed to create role")
    });

    const countEnabledPages = (role: any) => {
        return PERMISSION_PAGES.filter(p => role[p.key]).length;
    };

    const handleTogglePermission = (roleId: number, key: string, value: boolean) => {
        const role = roles.find((r: any) => r.id === roleId);
        if (!role) return;

        // Optimistic update
        queryClient.setQueryData(['roles-list'], (old: any) =>
            old.map((r: any) => r.id === roleId ? { ...r, [key]: value } : r)
        );
    };

    const handleBulkToggle = (roleId: number, value: boolean) => {
        const role = roles.find((r: any) => r.id === roleId);
        if (!role) return;

        const updatedRole = { ...role };
        PERMISSION_PAGES.forEach(p => {
            updatedRole[p.key] = value;
        });

        queryClient.setQueryData(['roles-list'], (old: any) =>
            old.map((r: any) => r.id === roleId ? updatedRole : r)
        );
    };
    const [settings, setSettings] = useState({
        clinicName: '',
        address: '',
        city: '',
        phone: '',
        email: '',
        whatsapp: '',
        ice: '',
        ifTax: '',
        rc: '',
        vatNumber: '',
        kraPin: '',
        defaultDuration: '45',
        openingTime: '08:00',
        closingTime: '18:00',
        allowDeletion: true
    });

    const { data: clinicSettings, isLoading: settingsLoading } = useQuery({
        queryKey: ['clinic-settings'],
        queryFn: async () => (await api.get('core/clinic-settings/current/')).data,
    });

    const updateMutation = useMutation({
        mutationFn: (data: any) => api.patch('core/clinic-settings/current/', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['clinic-settings'] });
            toast.success("Settings saved successfully");
        },
        onError: () => toast.error("Failed to save settings")
    });

    useEffect(() => {
        if (clinicSettings) {
            setSettings({
                clinicName: clinicSettings.name || '',
                address: clinicSettings.address || '',
                city: clinicSettings.city || '',
                phone: clinicSettings.phone || '',
                email: clinicSettings.email || '',
                whatsapp: clinicSettings.whatsapp || '',
                ice: clinicSettings.ice || '',
                ifTax: clinicSettings.if_tax || '',
                rc: clinicSettings.rc || '',
                vatNumber: clinicSettings.vat_number || '',
                kraPin: clinicSettings.kra_pin || '',
                defaultDuration: String(clinicSettings.default_duration || '45'),
                openingTime: clinicSettings.opening_time?.slice(0, 5) || '08:00',
                closingTime: clinicSettings.closing_time?.slice(0, 5) || '18:00',
                allowDeletion: clinicSettings.allow_patient_deletion ?? true
            });
        }
    }, [clinicSettings]);

    const { data: usersData = [], isLoading: usersLoading } = useQuery({
        queryKey: ['users-list'],
        queryFn: async () => {
            const res = await api.get('core/users/');
            return Array.isArray(res.data) ? res.data : res.data?.results || [];
        },
    });

    const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<any>(null);
    const [userForm, setUserForm] = useState({
        username: '',
        password: '',
        email: '',
        first_name: '',
        last_name: '',
        user_role: '',
        is_active: true,
        phone_number: ''
    });

    const userMutation = useMutation({
        mutationFn: async (data: any) => {
            const payload = { ...data };
            if (editingUser && !payload.password) delete payload.password;
            if (editingUser) return api.patch(`core/users/${editingUser.id}/`, payload);
            return api.post('core/users/', payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users-list'] });
            setIsUserDialogOpen(false);
            setEditingUser(null);
            toast.success(editingUser ? "User updated successfully" : "User created successfully");
        },
        onError: (err: any) => {
            const msg = err.response?.data ? Object.values(err.response.data).flat().join(' ') : "Action failed";
            toast.error(msg);
        }
    });

    const deleteUserMutation = useMutation({
        mutationFn: (userId: number) => api.delete(`core/users/${userId}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users-list'] });
            toast.success("Team member removed");
        },
        onError: () => toast.error("Could not remove team member")
    });

    const handleOpenUserDialog = (user: any = null) => {
        if (user) {
            setEditingUser(user);
            setUserForm({
                username: user.username,
                password: '',
                email: user.email || '',
                first_name: user.first_name || '',
                last_name: user.last_name || '',
                user_role: String(user.user_role || ''),
                is_active: user.is_active ?? true,
                phone_number: user.phone_number || ''
            });
        } else {
            setEditingUser(null);
            setUserForm({
                username: '',
                password: '',
                email: '',
                first_name: '',
                last_name: '',
                user_role: roles.length > 0 ? String(roles[0].id) : '',
                is_active: true,
                phone_number: ''
            });
        }
        setIsUserDialogOpen(true);
    };

    const logoMutation = useMutation({
        mutationFn: (formData: FormData) => api.patch('core/clinic-settings/current/', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['clinic-settings'] });
            toast.success("Logo updated successfully");
        },
        onError: () => toast.error("Failed to update logo")
    });

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setZoom(1);
        setCrop({ x: 0, y: 0 });

        const reader = new FileReader();
        reader.onload = () => {
            setLogoToCrop(reader.result?.toString() || null);
            setIsCropDialogOpen(true);
        };
        reader.readAsDataURL(file);

        // Reset input value to allow selecting same file again
        e.target.value = '';
    };

    const handleConfirmCrop = async () => {
        if (!logoToCrop || !croppedAreaPixels) return;

        setIsProcessing(true);
        try {
            const croppedBlob = await getCroppedImg(logoToCrop, croppedAreaPixels);
            if (!croppedBlob) {
                setIsProcessing(false);
                return;
            }

            const fd = new FormData();
            fd.append('logo', croppedBlob, 'clinic-logo.png');
            await logoMutation.mutateAsync(fd);
            setIsCropDialogOpen(false);
        } catch (e) {
            console.error(e);
            toast.error("Failed to crop image");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleLogoDelete = () => {
        updateMutation.mutate({ logo: null });
    };

    const tabs = [
        { name: 'General', icon: Settings },
        { name: 'Permissions', icon: Shield },
        { name: 'Users', icon: Users },
        { name: 'Subscription', icon: CreditCard },
    ];

    const handleSave = () => {
        updateMutation.mutate({
            name: settings.clinicName,
            address: settings.address,
            city: settings.city,
            phone: settings.phone,
            email: settings.email,
            whatsapp: settings.whatsapp,
            ice: settings.ice,
            if_tax: settings.ifTax,
            rc: settings.rc,
            vat_number: settings.vatNumber,
            kra_pin: settings.kraPin,
            default_duration: Number(settings.defaultDuration),
            opening_time: settings.openingTime.length === 5 ? `${settings.openingTime}:00` : settings.openingTime,
            closing_time: settings.closingTime.length === 5 ? `${settings.closingTime}:00` : settings.closingTime,
            allow_patient_deletion: settings.allowDeletion
        });
    };

    return (
        <div className="max-w-[1200px] mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-black text-[#0A1B39] tracking-tight mb-2">Settings</h1>
                <p className="text-gray-500 text-sm font-medium">Manage your clinic preferences, team members, and billing</p>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 border-b border-gray-200 pb-px">
                {tabs.map((tab) => (
                    <button
                        key={tab.name}
                        onClick={() => setActiveTab(tab.name)}
                        className={cn(
                            "flex items-center gap-2 px-6 py-4 text-sm font-bold transition-all relative",
                            activeTab === tab.name
                                ? "text-[#00A8E8]"
                                : "text-gray-400 hover:text-gray-600"
                        )}
                    >
                        <tab.icon size={18} />
                        {tab.name}
                        {activeTab === tab.name && (
                            <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#00A8E8] rounded-t-full shadow-[0_-4px_12px_rgba(0,168,232,0.4)]" />
                        )}
                    </button>
                ))}
            </div>

            {activeTab === 'General' ? (
                <div className="space-y-8">
                    <Card className="rounded-[40px] border-0 shadow-2xl shadow-blue-900/5 overflow-hidden bg-white">
                        <div className="p-10 border-b border-gray-50 flex items-center justify-between bg-slate-50/50">
                            <div>
                                <h2 className="text-xl font-black text-[#0A1B39] tracking-tight">Clinic Settings</h2>
                                <p className="text-[11px] font-black text-[#00A8E8] uppercase tracking-[0.2em] mt-1">Global Configuration</p>
                            </div>
                        </div>

                        <div className="p-10 space-y-12">
                            {/* Clinic Information */}
                            <section className="space-y-8">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-1.5 h-6 bg-[#00A8E8] rounded-full" />
                                    <h3 className="text-lg font-black text-[#0A1B39] tracking-tight">Clinic Information</h3>
                                </div>

                                <div className="space-y-6">
                                    <Label className="text-[11px] font-black uppercase text-gray-400 tracking-widest">Clinic Logo</Label>
                                    <div className="flex items-start gap-8">
                                        <div className="w-40 h-40 rounded-3xl border-2 border-dashed border-gray-100 flex flex-col items-center justify-center bg-[#FCFDFE] group hover:border-[#00A8E8]/30 transition-all p-4">
                                            <img
                                                src={clinicSettings?.logo || `https://ui-avatars.com/api/?name=${encodeURIComponent(settings.clinicName || 'Clinic')}&background=00A8E8&color=fff&size=120&bold=true`}
                                                alt="Clinic Logo"
                                                className="w-full h-full object-contain mix-blend-multiply"
                                            />
                                        </div>
                                        <div className="space-y-4 pt-4">
                                            <div className="flex gap-3">
                                                <Button
                                                    variant="destructive"
                                                    onClick={handleLogoDelete}
                                                    disabled={updateMutation.isPending || logoMutation.isPending}
                                                    className="bg-[#EF4444] hover:bg-red-600 rounded-xl h-10 px-6 font-black text-[11px] uppercase tracking-widest"
                                                >
                                                    Delete Logo
                                                </Button>
                                                <div className="relative overflow-hidden">
                                                    <Button
                                                        disabled={logoMutation.isPending}
                                                        onClick={() => fileInputRef.current?.click()}
                                                        className="bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-xl h-10 px-6 font-black text-[11px] uppercase tracking-widest"
                                                    >
                                                        {logoMutation.isPending ? "Uploading..." : "Change Photo"}
                                                    </Button>
                                                    <input
                                                        type="file"
                                                        ref={fileInputRef}
                                                        onChange={handleLogoUpload}
                                                        accept="image/*"
                                                        className="hidden"
                                                    />
                                                </div>
                                            </div>
                                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-relaxed">
                                                Accepted formats: JPG, PNG, GIF, WEBP (max 2MB)
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-x-10 gap-y-8">
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">Clinic Name</Label>
                                        <Input
                                            value={settings.clinicName}
                                            onChange={(e) => setSettings({ ...settings, clinicName: e.target.value })}
                                            className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 transition-all"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">Address</Label>
                                        <Input
                                            value={settings.address}
                                            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                                            className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 transition-all"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">City</Label>
                                        <Input
                                            value={settings.city}
                                            onChange={(e) => setSettings({ ...settings, city: e.target.value })}
                                            className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 transition-all"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">Phone</Label>
                                        <Input
                                            value={settings.phone}
                                            onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                                            className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 transition-all"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">Email</Label>
                                        <Input
                                            value={settings.email}
                                            onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                                            className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 transition-all"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">WhatsApp (with country code)</Label>
                                        <div className="relative">
                                            <Input
                                                value={settings.whatsapp}
                                                onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                                                className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 pl-14"
                                            />
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center opacity-50">
                                                <img src="https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg" alt="WA" className="w-5 h-5" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <div className="h-px bg-slate-50" />

                            {/* Tax Information */}
                            <section className="space-y-8">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-1.5 h-6 bg-[#00A8E8] rounded-full" />
                                    <h3 className="text-lg font-black text-[#0A1B39] tracking-tight">Tax Information</h3>
                                </div>

                                <div className="grid grid-cols-2 gap-x-10 gap-y-8">
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">ICE</Label>
                                        <Input
                                            value={settings.ice}
                                            onChange={(e) => setSettings({ ...settings, ice: e.target.value })}
                                            className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">IF</Label>
                                        <Input
                                            value={settings.ifTax}
                                            onChange={(e) => setSettings({ ...settings, ifTax: e.target.value })}
                                            className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">RC</Label>
                                        <Input
                                            value={settings.rc}
                                            onChange={(e) => setSettings({ ...settings, rc: e.target.value })}
                                            className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest text-[#00A8E8]">VAT Number</Label>
                                        <Input
                                            value={settings.vatNumber}
                                            onChange={(e) => setSettings({ ...settings, vatNumber: e.target.value })}
                                            className="h-14 rounded-2xl border-[#00A8E8]/20 bg-blue-50/10 font-black text-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/10 transition-all"
                                            placeholder="e.g. VAT-12345-X"
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest text-[#00A8E8]">KRA PIN / TIN</Label>
                                        <Input
                                            value={settings.kraPin}
                                            onChange={(e) => setSettings({ ...settings, kraPin: e.target.value })}
                                            className="h-14 rounded-2xl border-[#00A8E8]/20 bg-blue-50/10 font-black text-[#00A8E8] focus:ring-2 focus:ring-[#00A8E8]/10 transition-all"
                                            placeholder="e.g. P051234567A"
                                        />
                                    </div>
                                </div>
                            </section>

                            <div className="h-px bg-slate-50" />

                            {/* Appointments */}
                            <section className="space-y-8">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-1.5 h-6 bg-[#00A8E8] rounded-full" />
                                    <h3 className="text-lg font-black text-[#0A1B39] tracking-tight">Appointments</h3>
                                </div>

                                <div className="space-y-8">
                                    <div className="space-y-3 max-w-sm">
                                        <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">Default duration (minutes)</Label>
                                        <select
                                            value={settings.defaultDuration}
                                            onChange={(e) => setSettings({ ...settings, defaultDuration: e.target.value })}
                                            className="w-full h-14 rounded-2xl border border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 px-6 outline-none"
                                        >
                                            <option value="15">15 min</option>
                                            <option value="30">30 min</option>
                                            <option value="45">45 min</option>
                                            <option value="60">60 min</option>
                                            <option value="90">1:30 min</option>
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-2 gap-x-10 gap-y-8">
                                        <div className="space-y-3">
                                            <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">Opening Time</Label>
                                            <div className="relative">
                                                <Input
                                                    type="time"
                                                    value={settings.openingTime}
                                                    onChange={(e) => setSettings({ ...settings, openingTime: e.target.value })}
                                                    className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 pl-14"
                                                />
                                                <Clock size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" />
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest">Closing Time</Label>
                                            <div className="relative">
                                                <Input
                                                    type="time"
                                                    value={settings.closingTime}
                                                    onChange={(e) => setSettings({ ...settings, closingTime: e.target.value })}
                                                    className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 pl-14"
                                                />
                                                <Clock size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <div className="h-px bg-slate-50" />

                            {/* Security */}
                            <section className="space-y-8">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-1.5 h-6 bg-[#00A8E8] rounded-full" />
                                    <h3 className="text-lg font-black text-[#0A1B39] tracking-tight">Security</h3>
                                </div>

                                <div className="flex items-center gap-4 p-6 rounded-3xl bg-slate-50 border border-slate-100 transition-all hover:bg-slate-100/50 cursor-pointer"
                                    onClick={() => setSettings({ ...settings, allowDeletion: !settings.allowDeletion })}>
                                    <div className={cn(
                                        "w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all duration-200",
                                        settings.allowDeletion ? "bg-[#00A8E8] border-[#00A8E8] text-white" : "border-gray-200 bg-white"
                                    )}>
                                        {settings.allowDeletion && <CheckCircle2 size={16} />}
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-slate-800">Allow patient deletion</p>
                                        <p className="text-[11px] font-bold text-gray-400 mt-1 uppercase tracking-tight">If disabled, patients can only be deactivated, not permanently deleted.</p>
                                    </div>
                                </div>
                            </section>
                        </div>

                        <div className="p-10 bg-slate-50 border-t border-gray-100 flex items-center justify-end gap-4">
                            <Button
                                variant="ghost"
                                onClick={() => {
                                    if (clinicSettings) {
                                        setSettings({
                                            clinicName: clinicSettings.name || '',
                                            address: clinicSettings.address || '',
                                            city: clinicSettings.city || '',
                                            phone: clinicSettings.phone || '',
                                            email: clinicSettings.email || '',
                                            whatsapp: clinicSettings.whatsapp || '',
                                            ice: clinicSettings.ice || '',
                                            ifTax: clinicSettings.if_tax || '',
                                            rc: clinicSettings.rc || '',
                                            vatNumber: clinicSettings.vat_number || '',
                                            kraPin: clinicSettings.kra_pin || '',
                                            defaultDuration: String(clinicSettings.default_duration || '45'),
                                            openingTime: clinicSettings.opening_time?.slice(0, 5) || '08:00',
                                            closingTime: clinicSettings.closing_time?.slice(0, 5) || '18:00',
                                            allowDeletion: clinicSettings.allow_patient_deletion ?? true
                                        });
                                        toast.info("Changes discarded");
                                    }
                                }}
                                className="rounded-[24px] h-16 px-10 font-black uppercase text-xs tracking-widest text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all"
                            >
                                Discard Changes
                            </Button>
                            <Button
                                onClick={handleSave}
                                disabled={updateMutation.isPending}
                                className="bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-[24px] h-16 px-12 font-black uppercase text-xs tracking-widest shadow-xl shadow-blue-200 active:scale-95 transition-all flex items-center gap-4"
                            >
                                {updateMutation.isPending ? (
                                    <Loader2 className="animate-spin w-5 h-5" />
                                ) : (
                                    <Save size={20} />
                                )}
                                Save Settings
                            </Button>
                        </div>
                    </Card>
                </div>
            ) : activeTab === 'Permissions' ? (
                <div className="space-y-8">
                    {/* Access Management Instructions */}
                    <div className="p-6 rounded-3xl bg-blue-50/50 border border-blue-100 flex items-start gap-4 animate-in slide-in-from-top-2 duration-500">
                        <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#00A8E8] shadow-sm shrink-0">
                            <Info size={20} />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-sm font-black text-[#0A1B39]">Access Management</h3>
                            <p className="text-[11px] font-bold text-gray-500 leading-relaxed uppercase tracking-tight">
                                Enable or disable access to different pages for each role. Click on a role to expand and configure its permissions. <span className="text-[#00A8E8]">Administrators always have access to all pages.</span>
                            </p>
                        </div>
                    </div>

                    {/* Roles List */}
                    <div className="space-y-4">
                        {rolesLoading ? (
                            <div className="p-20 text-center animate-pulse">
                                <Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-300 mb-4" />
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Synchronizing Roles...</p>
                            </div>
                        ) : (
                            <>
                                {roles.map((role: any) => (
                                    <Card key={role.id} className="rounded-[32px] border-0 shadow-xl shadow-blue-900/5 overflow-hidden bg-white group">
                                        <div
                                            className="p-6 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
                                            onClick={() => setExpandedRole(expandedRole === role.id ? null : role.id)}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={cn(
                                                    "px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest",
                                                    role.is_admin ? "bg-blue-500 text-white" : "bg-blue-50 text-[#00A8E8]"
                                                )}>
                                                    {role.name}
                                                </div>
                                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                                    {countEnabledPages(role)}/{PERMISSION_PAGES.length} pages enabled
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                {role.is_admin && <ShieldCheck size={16} className="text-[#00A8E8]" />}
                                                <ChevronRight
                                                    size={20}
                                                    className={cn(
                                                        "text-gray-300 transition-transform duration-300",
                                                        expandedRole === role.id ? "rotate-90 text-[#00A8E8]" : "group-hover:translate-x-1"
                                                    )}
                                                />
                                            </div>
                                        </div>

                                        {expandedRole === role.id && (
                                            <div className="p-10 pt-0 space-y-10 animate-in slide-in-from-top-4 duration-500">
                                                <div className="h-px bg-slate-50" />

                                                <div className="flex items-center gap-3">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleBulkToggle(role.id, true)}
                                                        className="h-9 px-4 rounded-xl border-gray-100 font-black text-[10px] uppercase tracking-widest text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 transition-all border-2"
                                                    >
                                                        ✓ Enable All
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleBulkToggle(role.id, false)}
                                                        className="h-9 px-4 rounded-xl border-gray-100 font-black text-[10px] uppercase tracking-widest text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-all border-2"
                                                    >
                                                        ✕ Disable All
                                                    </Button>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                                    {PERMISSION_PAGES.map((page) => (
                                                        <div
                                                            key={page.key}
                                                            className={cn(
                                                                "p-6 rounded-3xl border-2 transition-all flex flex-col gap-4",
                                                                role[page.key]
                                                                    ? "bg-emerald-50/30 border-emerald-100/50"
                                                                    : "bg-slate-50 border-slate-100/50 opacity-60"
                                                            )}
                                                        >
                                                            <div className="flex items-center justify-between">
                                                                <div className={cn(
                                                                    "w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-200/50",
                                                                    role[page.key] ? "bg-emerald-400" : "bg-slate-300"
                                                                )}>
                                                                    <page.icon size={20} />
                                                                </div>
                                                                <Switch
                                                                    checked={role[page.key]}
                                                                    onCheckedChange={(val) => handleTogglePermission(role.id, page.key, val)}
                                                                    disabled={role.is_admin} // Admins always have access
                                                                />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-black text-[#0A1B39]">{page.label}</p>
                                                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight line-clamp-1">{page.desc}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="flex justify-end gap-3 pt-6">
                                                    <Button
                                                        variant="ghost"
                                                        onClick={() => deleteRoleMutation.mutate(role.id)}
                                                        disabled={role.is_admin || roles.length <= 1}
                                                        className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 font-black text-[10px] uppercase tracking-widest rounded-xl"
                                                    >
                                                        Delete Role
                                                    </Button>
                                                    <Button
                                                        onClick={() => updateRoleMutation.mutate(role as any)}
                                                        className="bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest rounded-xl h-11 px-8 shadow-lg shadow-blue-200"
                                                    >
                                                        Save {role.name} Permissions
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </Card>
                                ))}

                                <Button
                                    onClick={() => setIsNewRoleDialogOpen(true)}
                                    className="w-full h-16 rounded-[24px] bg-slate-50 border-2 border-dashed border-slate-200 text-slate-400 font-black uppercase text-[11px] tracking-widest hover:bg-slate-100 hover:border-slate-300 transition-all flex items-center justify-center gap-3"
                                >
                                    <Plus size={20} /> Create New Role
                                </Button>
                            </>
                        )}
                    </div>

                    <div className="flex justify-end pt-8">
                        <Button
                            onClick={() => {
                                roles.forEach((role: any) => updateRoleMutation.mutate(role));
                                toast.success("All permissions updated");
                            }}
                            className="bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-[24px] h-16 px-12 font-black uppercase text-xs tracking-widest shadow-xl shadow-blue-200 active:scale-95 transition-all flex items-center gap-4"
                        >
                            <Save size={20} />
                            Save All Permissions
                        </Button>
                    </div>
                </div>
            ) : activeTab === 'Users' ? (
                <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                    <Card className="rounded-[40px] border-0 shadow-2xl shadow-blue-900/5 overflow-hidden bg-white">
                        <div className="p-10 border-b border-gray-50 flex items-center justify-between bg-slate-50/50">
                            <div>
                                <h2 className="text-xl font-black text-[#0A1B39] tracking-tight">User Management</h2>
                                <p className="text-[11px] font-black text-[#00A8E8] uppercase tracking-[0.2em] mt-1">Team & Access Control</p>
                            </div>
                            <Button
                                onClick={() => handleOpenUserDialog()}
                                className="bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-2xl h-12 px-8 font-black uppercase text-[11px] tracking-widest shadow-lg shadow-blue-100 flex items-center gap-2"
                            >
                                <Plus size={18} /> Add
                            </Button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-gray-50 bg-slate-50/20">
                                        <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Member</th>
                                        <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Email</th>
                                        <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Access Role</th>
                                        <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Account Status</th>
                                        <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Activity Track</th>
                                        <th className="px-6 py-4 text-right"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50/50">
                                    {usersData.length === 0 && !usersLoading && (
                                        <tr><td colSpan={6} className="py-20 text-center text-gray-300 font-bold uppercase italic tracking-widest">No users Found</td></tr>
                                    )}
                                    {usersData.map((user: any) => (
                                        <tr key={user.id} className="group hover:bg-slate-50/80 transition-all duration-200">
                                            <td className="px-6 py-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-white flex items-center justify-center text-[#00A8E8] font-black text-[13px] border border-blue-50 shadow-sm uppercase shrink-0">
                                                        {user.avatar ? (
                                                            <img src={user.avatar} alt="" className="w-full h-full object-cover rounded-xl" />
                                                        ) : (
                                                            `${user.first_name?.[0] || 'U'}${user.last_name?.[0] || '?'}`
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-black text-[#0A1B39] text-[13px] truncate">
                                                            {user.first_name} {user.last_name}
                                                        </p>
                                                        <p className="text-[10px] font-bold text-gray-400 tracking-tight">@{user.username}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <p className="text-[12px] font-bold text-gray-500 truncate max-w-[150px]">{user.email || '-'}</p>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className={cn(
                                                    "inline-flex items-center px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border",
                                                    user.role_data?.is_admin
                                                        ? "bg-rose-50 text-rose-500 border-rose-100"
                                                        : "bg-slate-50 text-slate-500 border-slate-100"
                                                )}>
                                                    <Shield size={10} className="mr-1.5 opacity-50" />
                                                    {user.role_data?.name || user.role || 'Member'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className={cn(
                                                    "inline-flex items-center px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm",
                                                    user.is_active
                                                        ? "bg-emerald-50 text-emerald-600"
                                                        : "bg-rose-50 text-rose-500"
                                                )}>
                                                    <div className={cn("w-1.5 h-1.5 rounded-full mr-1.5", user.is_active ? "bg-emerald-500" : "bg-rose-500")} />
                                                    {user.is_active ? 'Online' : 'Disabled'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="flex flex-col">
                                                    <span className="text-[11px] font-bold text-slate-600">
                                                        {user.last_login ? new Date(user.last_login).toLocaleDateString('en-GB') : 'Unrecorded'}
                                                    </span>
                                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-tighter">
                                                        {user.last_login ? new Date(user.last_login).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : 'No logins yet'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleOpenUserDialog(user)}
                                                        className="w-9 h-9 rounded-xl text-gray-400 hover:text-[#00A8E8] hover:bg-white hover:border-blue-100 border border-transparent shadow-none"
                                                    >
                                                        <Edit2 size={16} />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => {
                                                            if (confirm(`Permanent removal of ${user.username}?`)) {
                                                                deleteUserMutation.mutate(user.id)
                                                            }
                                                        }}
                                                        className="w-9 h-9 rounded-xl text-gray-400 hover:text-rose-500 hover:bg-white hover:border-rose-100 border border-transparent shadow-none"
                                                    >
                                                        <Trash2 size={16} />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>
            ) : (
                <Card className="p-20 text-center rounded-[40px] border-0 shadow-2xl shadow-blue-900/5 bg-white space-y-6">
                    <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                        <ShieldCheck size={48} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-[#0A1B39]">{activeTab} Module</h2>
                        <p className="text-gray-400 font-bold text-sm tracking-widest mt-2 uppercase">Management center coming soon</p>
                    </div>
                </Card>
            )}

            {/* Global Dialogs */}
            <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}>
                <DialogContent className="max-w-[600px] rounded-[32px] p-0 overflow-hidden border-0 shadow-2xl bg-white">
                    <DialogHeader className="p-8 bg-slate-50/50 border-b border-gray-100/50">
                        <DialogTitle className="text-xl font-black text-[#0A1B39] tracking-tight flex items-center gap-3">
                            <div className="w-12 h-12 rounded-[18px] bg-white border border-gray-100 flex items-center justify-center text-[#00A8E8] shadow-sm">
                                {editingUser ? <Edit2 size={22} /> : <UserPlus size={22} />}
                            </div>
                            <div className="flex flex-col">
                                <span className="leading-tight">{editingUser ? 'Edit User' : 'Add User'}</span>
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">Clinical Access Control</span>
                            </div>
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            Fill in the details to manage this user's account and access.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="p-10 space-y-8 max-h-[75vh] overflow-y-auto custom-scrollbar">
                        <div className="grid grid-cols-2 gap-8">
                            {/* Left Column */}
                            <div className="space-y-6">
                                <div className="space-y-2.5">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">Username</Label>
                                    <Input
                                        value={userForm.username || ''}
                                        onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                                        placeholder="Username"
                                        className="h-12 rounded-xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 focus:border-[#00A8E8] transition-all px-5"
                                    />
                                </div>

                                <div className="space-y-2.5">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">Email</Label>
                                    <Input
                                        value={userForm.email || ''}
                                        onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                                        placeholder="Email Address"
                                        className="h-12 rounded-xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 focus:border-[#00A8E8] transition-all px-5"
                                    />
                                </div>

                                <div className="space-y-2.5">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">Role</Label>
                                    <Select
                                        value={String((userForm as any).user_role || '')}
                                        onValueChange={(v: string) => setUserForm({ ...userForm, user_role: v } as any)}
                                    >
                                        <SelectTrigger className="h-12 rounded-xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 focus:border-[#00A8E8] transition-all px-5">
                                            <SelectValue placeholder="Select role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {roles.map((r: any) => (
                                                <SelectItem key={r.id} value={String(r.id)} className="font-bold">
                                                    {r.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Right Column */}
                            <div className="space-y-6">
                                <div className="space-y-2.5">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">Full Name</Label>
                                    <Input
                                        value={`${userForm.first_name || ''} ${userForm.last_name || ''}`.trim()}
                                        onChange={(e) => {
                                            const parts = e.target.value.split(' ');
                                            const firstName = parts[0] || '';
                                            const lastName = parts.slice(1).join(' ') || '';
                                            setUserForm({ ...userForm, first_name: firstName, last_name: lastName });
                                        }}
                                        placeholder="Full Name"
                                        className="h-12 rounded-xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 focus:border-[#00A8E8] transition-all px-5"
                                    />
                                </div>

                                <div className="space-y-2.5">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">Phone</Label>
                                    <Input
                                        value={(userForm as any).phone_number || ''}
                                        onChange={(e) => setUserForm({ ...userForm, phone_number: e.target.value } as any)}
                                        placeholder="Phone Number"
                                        className="h-12 rounded-xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 focus:border-[#00A8E8] transition-all px-5"
                                    />
                                </div>

                                <div className="space-y-2.5">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">
                                        Password {editingUser && <span className="text-[9px] text-gray-400 normal-case font-medium ml-1">(Optional)</span>}
                                        {!editingUser && <span className="text-rose-500 ml-1">*</span>}
                                    </Label>
                                    <Input
                                        type="password"
                                        value={userForm.password || ''}
                                        onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                                        placeholder="••••••••"
                                        className="h-12 rounded-xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 focus:border-[#00A8E8] transition-all px-5"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-4 px-5 rounded-2xl bg-[#E0F2FE]/50 border border-[#BAE6FD]">
                            <Switch
                                id="active-account"
                                checked={userForm.is_active}
                                onCheckedChange={(v: boolean) => setUserForm({ ...userForm, is_active: v })}
                                className="data-[state=checked]:bg-[#00A8E8]"
                            />
                            <Label htmlFor="active-account" className="text-sm font-black text-[#0369A1] cursor-pointer">
                                Active Account
                            </Label>
                        </div>
                    </div>

                    <DialogFooter className="p-8 bg-slate-50 border-t border-gray-100 flex items-center justify-end gap-4">
                        <Button
                            variant="ghost"
                            onClick={() => setIsUserDialogOpen(false)}
                            className="rounded-2xl h-14 px-8 font-black uppercase text-[11px] tracking-widest text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all border-0 shadow-none"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={() => {
                                const data = { ...userForm };
                                if (editingUser && !data.password) delete (data as any).password;
                                userMutation.mutate(data);
                            }}
                            disabled={userMutation.isPending}
                            className="bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-2xl h-14 px-12 font-black uppercase text-[11px] tracking-widest shadow-xl shadow-blue-100 active:scale-95 transition-all flex items-center gap-2"
                        >
                            {userMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : (editingUser ? 'Save' : 'Save')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Logo Cropper Dialog */}
            <Dialog open={isCropDialogOpen} onOpenChange={setIsCropDialogOpen}>
                <DialogContent className="max-w-[95vw] md:max-w-[700px] rounded-[32px] p-0 overflow-hidden border-0 shadow-2xl bg-white transition-all duration-500 flex flex-col max-h-[90vh]">
                    <DialogHeader className="p-6 md:p-8 bg-slate-50/50 border-b border-gray-100/50 shrink-0">
                        <DialogTitle className="text-xl font-black text-[#0A1B39] tracking-tight flex items-center gap-3">
                            <div className="w-10 h-10 md:w-12 md:h-12 rounded-[16px] md:rounded-[18px] bg-white border border-gray-100 flex items-center justify-center text-[#00A8E8] shadow-sm">
                                <Crop size={20} />
                            </div>
                            <div className="flex flex-col text-left">
                                <span className="text-lg md:text-xl leading-tight">Branding Sync</span>
                                <span className="text-[9px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">Clinic Identity Management</span>
                            </div>
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            Frame and crop your clinic logo for documentation and branding.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        <div className="relative">
                            <div className="relative h-[220px] md:h-[360px] w-full bg-[#0F172A] overflow-hidden">
                                {(isProcessing || logoMutation.isPending) && (
                                    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/40 backdrop-blur-md transition-all duration-300">
                                        <div className="w-12 h-12 rounded-full border-t-2 border-[#00A8E8] animate-spin" />
                                        <p className="text-white text-[9px] font-black uppercase tracking-[0.2em] mt-4 animate-pulse">Processing Canvas...</p>
                                    </div>
                                )}
                                {logoToCrop && (
                                    <Cropper
                                        image={logoToCrop}
                                        crop={crop}
                                        zoom={zoom}
                                        aspect={1}
                                        onCropChange={setCrop}
                                        onZoomChange={setZoom}
                                        onCropComplete={(_, pixels) => setCroppedAreaPixels(pixels)}
                                        showGrid={true}
                                    />
                                )}
                            </div>

                            {/* Centered Overlay Controls (Floating) */}
                            <div className="absolute bottom-4 right-4 md:bottom-6 md:right-6">
                                <Button
                                    variant="secondary"
                                    size="icon"
                                    onClick={() => { setZoom(1); setCrop({ x: 0, y: 0 }); }}
                                    className="h-9 h-9 md:h-10 md:w-10 rounded-xl bg-white/95 backdrop-blur shadow-2xl border-0 hover:bg-white text-slate-700 active:scale-95 transition-all"
                                    title="Reset View"
                                >
                                    <RefreshCcw size={16} />
                                </Button>
                            </div>
                        </div>

                        <div className="p-6 md:p-8 pt-4 space-y-6 md:space-y-8 bg-white">
                            <div className="space-y-3">
                                <div className="flex justify-between items-center px-1">
                                    <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest flex items-center gap-2">
                                        <Search size={12} /> Precision magnification
                                    </Label>
                                    <span className="text-[11px] font-black text-[#00A8E8] bg-blue-50/80 px-4 py-1.5 rounded-full border border-blue-100/50">{Math.round(zoom * 100)}%</span>
                                </div>

                                <div className="flex items-center gap-4">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setZoom(Math.max(1, zoom - 0.2))}
                                        className="h-10 w-10 shrink-0 border border-gray-100 rounded-xl text-gray-400 hover:text-[#00A8E8] hover:bg-blue-50 transition-all active:scale-90"
                                    >
                                        <ZoomOut size={18} />
                                    </Button>

                                    <div className="flex-1 px-1">
                                        <input
                                            type="range"
                                            value={zoom}
                                            min={1}
                                            max={3}
                                            step={0.01}
                                            onChange={(e) => setZoom(Number(e.target.value))}
                                            className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-[#00A8E8] transition-all"
                                        />
                                    </div>

                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setZoom(Math.min(3, zoom + 0.2))}
                                        className="h-10 w-10 shrink-0 border border-gray-100 rounded-xl text-gray-400 hover:text-[#00A8E8] hover:bg-blue-50 transition-all active:scale-90"
                                    >
                                        <ZoomIn size={18} />
                                    </Button>
                                </div>
                            </div>

                            <div className="grid grid-cols-[auto_1fr] items-center gap-4 p-4 rounded-2xl bg-[#F8FBFF] border border-blue-100/30">
                                <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#00A8E8] shadow-sm">
                                    <ImageIcon size={18} />
                                </div>
                                <p className="text-[10px] md:text-[11px] font-bold text-slate-500/80 leading-snug uppercase tracking-tight">
                                    Pan and frame your logo. This version will be used for all documentation including <span className="text-[#00A8E8] font-black">prescriptions</span> and <span className="text-[#00A8E8] font-black">billing</span>.
                                </p>
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="p-6 md:p-10 bg-slate-50 border-t border-gray-100 flex items-center justify-end gap-4 shrink-0">
                        <Button
                            variant="ghost"
                            onClick={() => setIsCropDialogOpen(false)}
                            className="rounded-[20px] h-14 px-8 font-black uppercase text-[11px] tracking-widest text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all border-0 shadow-none"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleConfirmCrop}
                            disabled={logoMutation.isPending}
                            className="bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-[20px] h-14 px-12 font-black uppercase text-[11px] tracking-widest shadow-xl shadow-blue-200 active:scale-95 transition-all flex items-center gap-3 border-0"
                        >
                            {logoMutation.isPending ? (
                                <Loader2 className="animate-spin" size={18} />
                            ) : (
                                <>
                                    <CheckCircle2 size={18} className="opacity-80" />
                                    Confirm & Submit Logo
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {/* New Role Dialog */}
            <Dialog open={isNewRoleDialogOpen} onOpenChange={setIsNewRoleDialogOpen}>
                <DialogContent className="max-w-[500px] rounded-[32px] p-0 overflow-hidden border-0 shadow-2xl bg-white">
                    <DialogHeader className="p-8 bg-slate-50/50 border-b border-gray-100/50">
                        <DialogTitle className="text-xl font-black text-[#0A1B39] tracking-tight flex items-center gap-3">
                            <div className="w-12 h-12 rounded-[18px] bg-white border border-gray-100 flex items-center justify-center text-[#00A8E8] shadow-sm">
                                <Plus size={22} />
                            </div>
                            <div className="flex flex-col">
                                <span className="leading-tight">Create New Role</span>
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">Custom Permissions</span>
                            </div>
                        </DialogTitle>
                    </DialogHeader>

                    <div className="p-10 space-y-8">
                        <div className="space-y-3">
                            <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">Role Name</Label>
                            <Input
                                value={newRoleForm.name}
                                onChange={(e) => setNewRoleForm({ ...newRoleForm, name: e.target.value })}
                                placeholder="e.g. Associate Dentist"
                                className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600"
                            />
                        </div>

                        <div className="flex items-center justify-between p-6 rounded-[24px] bg-[#F8FAFC] border border-blue-50/50">
                            <div className="space-y-0.5">
                                <p className="text-sm font-black text-slate-800">Administrator privileges</p>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">Full access to all system modules</p>
                            </div>
                            <Switch
                                checked={newRoleForm.is_admin}
                                onCheckedChange={(v) => setNewRoleForm({ ...newRoleForm, is_admin: v })}
                            />
                        </div>
                    </div>

                    <DialogFooter className="p-8 bg-slate-50 border-t border-gray-100 flex items-center justify-end gap-3">
                        <Button
                            variant="ghost"
                            onClick={() => setIsNewRoleDialogOpen(false)}
                            className="rounded-2xl h-14 px-8 font-black uppercase text-[11px] tracking-widest text-gray-400 hover:text-gray-600"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={() => createRoleMutation.mutate(newRoleForm)}
                            disabled={createRoleMutation.isPending || !newRoleForm.name}
                            className="bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-2xl h-14 px-10 font-black uppercase text-[11px] tracking-widest shadow-xl shadow-blue-200 active:scale-95 flex items-center gap-2"
                        >
                            {createRoleMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : (
                                <>
                                    <Plus size={18} className="opacity-80" /> Create Role
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default SettingsPage;
