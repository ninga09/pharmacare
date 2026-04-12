import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus, Search, Edit2, Trash2, Pill, Folder,
    CircleDot, CheckCircle2, ChevronDown,
    FileText, Hash, DollarSign, Calculator,
    ShieldCheck, Activity, Package, Layers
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
import DiagnosesDialog from './DiagnosesDialog';
import CategoriesDialog from './CategoriesDialog';
import MedicationsDialog from './MedicationsDialog';

const KRA_CODES = [
    { code: '85121801', name: 'Dental consultation and examination' },
    { code: '85121802', name: 'Preventive dental services' },
    { code: '85121803', name: 'Restorative dental services' },
    { code: '85121804', name: 'Endodontic services' },
    { code: '85121805', name: 'Oral surgery and extractions' },
    { code: '85121806', name: 'Periodontal services' },
    { code: '85121807', name: 'Prosthodontic services' },
    { code: '85121808', name: 'Dental implant services' },
    { code: '85121809', name: 'Orthodontic services' },
    { code: '85121810', name: 'Cosmetic dental services' },
    { code: '85121811', name: 'Pediatric dental services' },
    { code: '85121899', name: 'Other dental services' },
];

const SpecialtyIcon = ({ category }: { category: string }) => {
    const cat = category?.toUpperCase();
    if (cat?.includes('CONSULT')) return <CircleDot size={16} className="text-blue-500" />;
    if (cat?.includes('SURGERY')) return <Layers size={16} className="text-rose-500" />;
    if (cat?.includes('COSMETIC')) return <Pill size={16} className="text-purple-500" />;
    if (cat?.includes('ORTHO')) return <Calculator size={16} className="text-indigo-500" />;
    return <Folder size={16} className="text-slate-400" />;
};

const TreatmentsPage = () => {
    const queryClient = useQueryClient();
    const colorInputRef = React.useRef<HTMLInputElement>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
    const [isDiagnosesDialogOpen, setIsDiagnosesDialogOpen] = useState(false);
    const [isCategoriesDialogOpen, setIsCategoriesDialogOpen] = useState(false);
    const [isMedicationsDialogOpen, setIsMedicationsDialogOpen] = useState(false);
    const [editingProcedure, setEditingProcedure] = useState<any>(null);
    const [formData, setFormData] = useState<any>({});

    // Queries
    const { data: procedures, isLoading } = useQuery({
        queryKey: ['procedures'],
        queryFn: async () => {
            const response = await api.get('treatments/procedures/');
            return response.data;
        }
    });

    const { data: categories } = useQuery({
        queryKey: ['procedure-categories'],
        queryFn: async () => {
            const response = await api.get('treatments/categories/');
            return response.data;
        }
    });

    const mutation = useMutation({
        mutationFn: async (data: any) => {
            if (editingProcedure) {
                return api.patch(`treatments/procedures/${editingProcedure.id}/`, data);
            }
            return api.post('treatments/procedures/', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['procedures'] });
            setIsAddDialogOpen(false);
            setEditingProcedure(null);
            toast.success(editingProcedure ? 'Procedure updated' : 'Procedure added');
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.delete(`treatments/procedures/${id}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['procedures'] });
            toast.success('Procedure deleted');
        }
    });

    const handleFormChange = (key: string, value: any) => {
        setFormData((prev: any) => ({ ...prev, [key]: value }));
    };

    const openAddEdit = (proc: any = null) => {
        setEditingProcedure(proc);
        setFormData(proc ? {
            code: proc.code,
            name: proc.name,
            category: proc.category,
            price_kes: proc.price_kes,
            tax_category: proc.tax_category,
            etims_code: proc.etims_code,
            unspsc_code: proc.unspsc_code,
            color: proc.color,
        } : {
            category: categories?.[0]?.id || '',
            tax_category: 'A',
            unspsc_code: '',
            color: '#00A8E8'
        });
        setIsAddDialogOpen(true);
    };

    const handleCommit = () => {
        mutation.mutate(formData);
    };

    const filteredProcedures = procedures?.filter((p: any) =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.code.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Grouping
    const groupedProcedures = filteredProcedures?.reduce((acc: any, p: any) => {
        const cat = p.category_name || 'UNCATEGORIZED';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(p);
        return acc;
    }, {});

    if (isLoading) return <div className="p-8 text-center text-gray-500 font-bold animate-pulse">Synchronizing Catalog...</div>;

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header Section */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-black text-[#0A1B39] tracking-tight">Treatments Catalog</h1>
                    <p className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] mt-1">Manage Clinical Inventory & eTIMS Coding</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <Button
                        onClick={() => setIsMedicationsDialogOpen(true)}
                        variant="outline"
                        className="h-14 px-6 rounded-2xl border-slate-200 bg-white hover:bg-slate-50 transition-all font-black text-[10px] uppercase tracking-widest gap-3 shadow-sm active:scale-95"
                    >
                        <Pill size={16} className="text-rose-500" /> Manage Medications
                    </Button>
                    <Button
                        onClick={() => setIsDiagnosesDialogOpen(true)}
                        variant="outline"
                        className="h-14 px-6 rounded-2xl border-slate-200 bg-white hover:bg-slate-50 transition-all font-black text-[10px] uppercase tracking-widest gap-3 shadow-sm active:scale-95"
                    >
                        <CircleDot size={16} className="text-blue-500" /> Manage Diagnoses
                    </Button>
                    <Button
                        onClick={() => setIsCategoriesDialogOpen(true)}
                        variant="outline"
                        className="h-14 px-6 rounded-2xl border-slate-200 bg-white hover:bg-slate-50 transition-all font-black text-[10px] uppercase tracking-widest gap-3 shadow-sm active:scale-95 text-slate-600"
                    >
                        <Layers size={16} className="text-indigo-500" /> Categories
                    </Button>
                    <Button
                        onClick={() => openAddEdit()}
                        className="h-14 px-8 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-3 shadow-lg shadow-blue-100 active:scale-95 transition-all"
                    >
                        <Plus size={18} /> Add a Procedure
                    </Button>
                </div>
            </div>

            {/* Catalog Content */}
            <div className="space-y-12">
                {groupedProcedures && Object.entries(groupedProcedures).map(([catCode, list]: [string, any]) => (
                    <div key={catCode} className="space-y-4">
                        <div className="flex items-center justify-between px-2">
                            <div className="flex items-center gap-3">
                                <div className="w-2 h-8 rounded-full bg-[#00A8E8]/20" />
                                <h2 className="text-lg font-black text-[#0A1B39] tracking-tight uppercase tracking-wider">
                                    <SpecialtyIcon category={catCode} />
                                    {catCode}
                                </h2>
                            </div>
                            <Badge variant="secondary" className="rounded-full bg-blue-50 text-[#00A8E8] font-black text-[10px] px-3 py-1 border-0">
                                {list.length} procedure(s)
                            </Badge>
                        </div>

                        <Card className="border-0 shadow-lg shadow-gray-200/40 rounded-[32px] overflow-hidden bg-white">
                            <CardContent className="p-0">
                                <table className="w-full">
                                    <thead className="bg-slate-50/50 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100/50">
                                        <tr>
                                            <th className="px-8 py-5 text-left">Code</th>
                                            <th className="px-8 py-5 text-left">Name</th>
                                            <th className="px-8 py-5 text-left">Unit Price</th>
                                            <th className="px-8 py-5 text-left">eTIMS Code</th>
                                            <th className="px-8 py-5 text-center">Color</th>
                                            <th className="px-8 py-5 text-center">Status</th>
                                            <th className="px-8 py-5 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50/50">
                                        {list.map((proc: any) => (
                                            <tr key={proc.id} className="group hover:bg-[#F0F9FF]/30 transition-colors duration-300">
                                                <td className="px-8 py-6">
                                                    <div className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg font-mono text-[11px] font-black inline-block">
                                                        {proc.code}
                                                    </div>
                                                </td>
                                                <td className="px-8 py-6">
                                                    <span className="text-sm font-black text-[#0A1B39] uppercase tracking-tight group-hover:text-[#00A8E8] transition-colors">{proc.name}</span>
                                                </td>
                                                <td className="px-8 py-6 font-black text-sm text-[#0A1B39]">
                                                    {new Intl.NumberFormat('en-KE').format(proc.price_kes)} Ksh
                                                </td>
                                                <td className="px-8 py-6">
                                                    {proc.etims_code ? (
                                                        <div className="flex flex-col gap-1">
                                                            <Badge className="bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-widest border-emerald-100/30 hover:bg-emerald-100">
                                                                {proc.etims_code}
                                                            </Badge>
                                                            <span className="text-[9px] font-bold text-gray-400 px-1">{proc.tax_category === 'A' ? 'Standard 16%' : 'Exempt'}</span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-[10px] font-black text-rose-400 uppercase italic">Uncoded</span>
                                                    )}
                                                </td>
                                                <td className="px-8 py-6 text-center">
                                                    <div
                                                        className="w-6 h-6 rounded-lg mx-auto shadow-sm ring-2 ring-white"
                                                        style={{ backgroundColor: proc.color }}
                                                    />
                                                </td>
                                                <td className="px-8 py-6 text-center">
                                                    <div className="flex items-center justify-center gap-1.5 text-emerald-500">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                        <span className="text-[10px] font-black uppercase tracking-wider">Active</span>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-6 text-right">
                                                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <Button
                                                            variant="ghost" size="icon"
                                                            onClick={() => openAddEdit(proc)}
                                                            className="h-10 w-10 text-slate-400 hover:text-[#00A8E8] hover:bg-blue-50 rounded-xl"
                                                        >
                                                            <Edit2 size={16} />
                                                        </Button>
                                                        <Button
                                                            variant="ghost" size="icon"
                                                            onClick={() => { if (window.confirm('Archive this procedure?')) deleteMutation.mutate(proc.id); }}
                                                            className="h-10 w-10 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl"
                                                        >
                                                            <Trash2 size={16} />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </CardContent>
                        </Card>
                    </div>
                ))}
            </div>

            {/* Add/Edit Dialog */}
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogContent className="max-w-2xl rounded-[32px] p-0 overflow-hidden border-0 shadow-2xl bg-white focus:outline-none">
                    <DialogHeader className="p-8 bg-slate-50/50 border-b border-gray-100/50">
                        <DialogTitle className="text-xl font-black text-[#0A1B39] tracking-tight flex items-center gap-3">
                            <div className="w-12 h-12 rounded-[18px] bg-white border border-gray-100 flex items-center justify-center text-[#00A8E8] shadow-sm">
                                {editingProcedure ? <Edit2 size={20} /> : <Plus size={24} />}
                            </div>
                            <div className="flex flex-col">
                                <span>{editingProcedure ? 'Edit Procedure' : 'Add New Procedure'}</span>
                            </div>
                        </DialogTitle>
                        <DialogDescription className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">Clinical Inventory Sync</DialogDescription>
                    </DialogHeader>

                    <div className="p-8 grid grid-cols-2 gap-6 max-h-[60vh] overflow-y-auto">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Internal Code</Label>
                            <div className="relative">
                                <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={14} />
                                <Input
                                    className="h-12 rounded-xl pl-10 border-gray-100 bg-slate-50 font-mono text-sm"
                                    placeholder="CONS01"
                                    value={formData?.code || ''}
                                    onChange={(e) => handleFormChange('code', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Procedure Category</Label>
                            <Select
                                value={formData?.category?.toString() || ''}
                                onValueChange={(val) => handleFormChange('category', parseInt(val))}
                            >
                                <SelectTrigger className="h-12 rounded-xl border-gray-100 bg-slate-50 font-bold text-[11px] uppercase tracking-wide">
                                    <SelectValue placeholder="Select Category" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-gray-100 bg-white shadow-2xl">
                                    {categories?.map((cat: any) => (
                                        <SelectItem key={cat.id} value={cat.id?.toString()} className="font-bold text-[10px] uppercase tracking-wide py-3">{cat.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="col-span-2 space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Procedure Name</Label>
                            <div className="relative">
                                <Stethoscope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={14} />
                                <Input
                                    className="h-12 rounded-xl pl-10 border-gray-100 bg-slate-50 font-black text-sm"
                                    placeholder="DENTAL CONSULTATION (SHA / CASH)"
                                    value={formData?.name || ''}
                                    onChange={(e) => handleFormChange('name', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Standard Price (Ksh)</Label>
                            <div className="relative">
                                <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-[#00A8E8]" size={14} />
                                <Input
                                    className="h-12 rounded-xl pl-10 border-gray-100 bg-slate-50 font-black text-sm"
                                    placeholder="0.00"
                                    type="number"
                                    value={formData?.price_kes || ''}
                                    onChange={(e) => handleFormChange('price_kes', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">KRA Tax Category</Label>
                            <Select value={formData?.tax_category || 'A'} onValueChange={(val) => handleFormChange('tax_category', val)}>
                                <SelectTrigger className="h-12 rounded-xl border-gray-100 bg-slate-50 font-bold text-[11px] uppercase tracking-wide">
                                    <SelectValue placeholder="Select Tax Category" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-gray-100 bg-white">
                                    <SelectItem value="A" className="font-bold text-[10px] uppercase tracking-wide">Category A (16% VAT)</SelectItem>
                                    <SelectItem value="B" className="font-bold text-[10px] uppercase tracking-wide">Category B (0% VAT)</SelectItem>
                                    <SelectItem value="C" className="font-bold text-[10px] uppercase tracking-wide">Category C (Exempt)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="col-span-2 space-y-4 pt-4 border-t border-gray-100">
                            <div className="flex items-center gap-2 mb-2">
                                <ShieldCheck size={14} className="text-emerald-500" />
                                <span className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">eTIMS Sync Identity</span>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-[9px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">KRA Item Code</Label>
                                    <Input
                                        className="h-11 rounded-xl border-emerald-50 bg-emerald-50/30 font-mono text-[11px] font-bold text-emerald-700"
                                        placeholder="P10023..."
                                        value={formData?.etims_code || ''}
                                        onChange={(e) => handleFormChange('etims_code', e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-[9px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Visual Chart Color</Label>
                                    <div className="flex items-center justify-between gap-4 h-12 px-4 rounded-xl border border-gray-100 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group" onClick={() => colorInputRef.current?.click()}>
                                        <input
                                            ref={colorInputRef}
                                            type="color"
                                            className="sr-only"
                                            value={formData?.color || '#00A8E8'}
                                            onChange={(e) => handleFormChange('color', e.target.value)}
                                        />
                                        <div
                                            className="flex-1 h-3 rounded-full shadow-inner ring-1 ring-black/5"
                                            style={{ backgroundColor: formData?.color || '#00A8E8' }}
                                        />
                                        <div className="bg-white px-2 py-1 rounded-md border border-gray-100 shadow-sm transition-all group-hover:scale-105">
                                            <span className="font-mono text-[10px] font-black text-gray-400 uppercase">{formData?.color || '#00A8E8'}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="col-span-2 space-y-2">
                                    <Label className="text-[9px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">UNSPSC Class Code (KRA)</Label>
                                    <Select
                                        value={formData?.unspsc_code || ''}
                                        onValueChange={(val) => handleFormChange('unspsc_code', val)}
                                    >
                                        <SelectTrigger className="h-11 rounded-xl border-emerald-50 bg-emerald-50/30 font-bold text-[10px] uppercase tracking-wide text-emerald-800">
                                            <SelectValue placeholder="--- Select KRA code ---" />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-gray-100 bg-white">
                                            {KRA_CODES.map((item) => (
                                                <SelectItem key={item.code} value={item.code} className="font-bold text-[10px] py-1.5 px-3">
                                                    {item.code} — {item.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="p-8 bg-slate-50 border-t border-gray-100 flex items-center justify-end gap-3">
                        <Button
                            variant="ghost"
                            onClick={() => setIsAddDialogOpen(false)}
                            className="rounded-xl h-12 px-6 font-black uppercase text-[10px] tracking-widest text-slate-400 hover:text-slate-600"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleCommit}
                            disabled={mutation.isPending}
                            className="bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-xl h-12 px-10 font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-100 flex items-center gap-2 active:scale-95 transition-all"
                        >
                            {mutation.isPending ? <Activity size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                            {editingProcedure ? 'Commit Changes' : 'Register Procedure'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <DiagnosesDialog
                open={isDiagnosesDialogOpen}
                onOpenChange={setIsDiagnosesDialogOpen}
            />

            <CategoriesDialog
                open={isCategoriesDialogOpen}
                onOpenChange={setIsCategoriesDialogOpen}
            />

            <MedicationsDialog
                open={isMedicationsDialogOpen}
                onOpenChange={setIsMedicationsDialogOpen}
            />
        </div>
    );
};

const Stethoscope = (props: any) => (
    <svg
        {...props}
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M4.8 2.3A.3.3 0 1 0 5 2a.3.3 0 0 0-.2.3Z" />
        <path d="M10 2v2" />
        <path d="M14 2v2" />
        <path d="M3 10v1a5 5 0 0 0 5 5h8a5 5 0 0 0 5-5v-1" />
        <path d="M12 21a5 5 0 0 0 5-5" />
        <path d="M12 21a5 5 0 0 1-5-5" />
        <path d="M12 11V3" />
    </svg>
);

export default TreatmentsPage;
