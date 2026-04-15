import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    X, Check, Trash2, Plus, Pill,
    Search, AlertCircle, Loader2
} from 'lucide-react';
import {
    Dialog, DialogContent, DialogHeader,
    DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import api from '@/api/axios';
import { toast } from 'sonner';

interface MedicationsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const DOSAGE_FORMS = [
    'Capsule',
    'Tablet',
    'Syrup',
    'Suspension',
    'Mouthwash',
    'Gel',
    'Cream',
    'Ointment',
    'Injection',
    'Drops'
];

const MedicationsDialog = ({ open, onOpenChange }: MedicationsDialogProps) => {
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [newMedication, setNewMedication] = useState({
        name: '',
        category: '',
        dosage_form: 'Tablet',
        default_dosage: '',
        default_duration: '7 days'
    });

    const { data: medications, isLoading } = useQuery({
        queryKey: ['medications'],
        queryFn: async () => {
            const response = await api.get('treatments/medications/');
            return response.data;
        },
        enabled: open
    });

    const addMutation = useMutation({
        mutationFn: (data: any) => api.post('treatments/medications/', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['medications'] });
            setNewMedication({
                name: '',
                category: '',
                dosage_form: 'Tablet',
                default_dosage: '',
                default_duration: '7 days'
            });
            toast.success('Medication added to clinical registry');
        },
        onError: () => toast.error('Failed to add medication. Please check fields.')
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }: { id: number; data: any }) =>
            api.patch(`treatments/medications/${id}/`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['medications'] });
            toast.success('Registry updated');
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.delete(`treatments/medications/${id}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['medications'] });
            toast.success('Medication removed');
        }
    });

    const filteredMedications = Array.isArray(medications) ? medications.filter((m: any) =>
        m.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.category?.toLowerCase().includes(searchTerm.toLowerCase())
    ) : [];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col rounded-[40px] p-0 overflow-hidden border-0 shadow-2xl bg-white">
                <DialogHeader className="p-8 pb-4 border-b border-gray-100 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3 text-left">
                        <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-500">
                            <Pill size={20} />
                        </div>
                        <div>
                            <DialogTitle className="text-xl font-black text-[#0A1B39] tracking-tight">Manage Medications</DialogTitle>
                            <DialogDescription className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Clinical Prescription Catalog</DialogDescription>
                        </div>
                    </div>
                    <button onClick={() => onOpenChange(false)} className="w-10 h-10 rounded-full hover:bg-gray-50 flex items-center justify-center text-gray-400">
                        <X size={20} />
                    </button>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-8 space-y-6">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-slate-500">
                            These medications appear in the dropdown when creating a prescription.
                        </p>
                        <div className="relative w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                            <Input
                                placeholder="Search registry..."
                                className="h-9 pl-9 rounded-xl border-gray-100 bg-slate-50 text-xs font-bold shadow-none"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Registry List */}
                    <div className="max-h-[50vh] overflow-y-auto rounded-2xl border border-gray-100 overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-slate-50/50 sticky top-0 z-10">
                                <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100">
                                    <th className="px-6 py-4 text-left">Name</th>
                                    <th className="px-6 py-4 text-left">Category</th>
                                    <th className="px-6 py-4 text-left">Form</th>
                                    <th className="px-6 py-4 text-left">Default Dosage</th>
                                    <th className="px-6 py-4 text-left">Duration</th>
                                    <th className="px-6 py-4 text-center">Active</th>
                                    <th className="px-6 py-4 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {isLoading ? (
                                    <tr><td colSpan={7} className="p-12 text-center animate-pulse"><Loader2 className="animate-spin inline-block mr-2 text-rose-500" /> <span className="font-black text-slate-300 uppercase tracking-widest text-xs">Synchronizing medications...</span></td></tr>
                                ) : filteredMedications.length === 0 ? (
                                    <tr><td colSpan={7} className="p-12 text-center font-bold text-slate-300 uppercase tracking-widest text-xs italic">No matching medications found</td></tr>
                                ) : filteredMedications.map((med: any) => (
                                    <tr key={med.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <td className="px-4 py-3">
                                            <Input
                                                className="h-10 rounded-xl border-slate-200 bg-white shadow-sm font-bold text-xs"
                                                defaultValue={med.name}
                                                onBlur={(e) => {
                                                    if (e.target.value !== med.name)
                                                        updateMutation.mutate({ id: med.id, data: { name: e.target.value } });
                                                }}
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Input
                                                className="h-10 rounded-xl border-slate-200 bg-white shadow-sm font-bold text-[11px] uppercase tracking-tighter"
                                                defaultValue={med.category}
                                                onBlur={(e) => {
                                                    if (e.target.value !== med.category)
                                                        updateMutation.mutate({ id: med.id, data: { category: e.target.value } });
                                                }}
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <select
                                                className="h-10 w-full rounded-xl border border-slate-200 bg-white shadow-sm text-xs font-bold px-2 outline-none"
                                                value={med.dosage_form}
                                                onChange={(e) => updateMutation.mutate({ id: med.id, data: { dosage_form: e.target.value } })}
                                            >
                                                {DOSAGE_FORMS.map(f => (
                                                    <option key={f} value={f}>{f}</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Input
                                                className="h-10 rounded-xl border-slate-200 bg-white shadow-sm text-xs"
                                                defaultValue={med.default_dosage}
                                                onBlur={(e) => {
                                                    if (e.target.value !== med.default_dosage)
                                                        updateMutation.mutate({ id: med.id, data: { default_dosage: e.target.value } });
                                                }}
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Input
                                                className="h-10 rounded-xl border-slate-200 bg-white shadow-sm text-xs font-bold w-full"
                                                defaultValue={med.default_duration}
                                                onBlur={(e) => {
                                                    if (e.target.value !== med.default_duration)
                                                        updateMutation.mutate({ id: med.id, data: { default_duration: e.target.value } });
                                                }}
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Checkbox
                                                checked={med.is_active}
                                                onCheckedChange={(checked) =>
                                                    updateMutation.mutate({ id: med.id, data: { is_active: checked } })
                                                }
                                                className="mt-1"
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <div className="flex gap-1 justify-center">
                                                <Button
                                                    variant="ghost" size="icon"
                                                    className="h-8 w-12 rounded-lg bg-[#00A8E8] hover:bg-[#0096D1] text-white shadow-sm shadow-blue-100"
                                                    onClick={() => { toast.info('Auto-saving change...'); }}
                                                >
                                                    <Check size={14} strokeWidth={3} />
                                                </Button>
                                                <Button
                                                    variant="ghost" size="icon"
                                                    className="h-8 w-8 rounded-lg bg-white border border-rose-100 text-rose-500 hover:bg-rose-50"
                                                    onClick={() => { if (window.confirm('Delete medication from registry?')) deleteMutation.mutate(med.id); }}
                                                >
                                                    <Trash2 size={14} />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Add Component - PharmaCare inspired footer action */}
                    <div className="space-y-4 pt-6 border-t border-gray-100 mt-2">
                        <div className="flex items-center gap-2">
                            <Plus size={16} className="text-[#00A8E8]" />
                            <h3 className="text-[11px] font-black uppercase text-[#0A1B39] tracking-widest">Add a new medication</h3>
                        </div>
                        <div className="flex flex-wrap lg:flex-nowrap items-end gap-3 p-4 bg-slate-50/50 rounded-3xl border border-slate-100">
                            <div className="flex-1 min-w-[200px] space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Name</Label>
                                <Input
                                    className="h-11 rounded-2xl border-gray-100 bg-white text-[11px] font-bold shadow-sm"
                                    placeholder="Ex: Amoxicillin 500mg"
                                    value={newMedication.name}
                                    onChange={(e) => setNewMedication({ ...newMedication, name: e.target.value })}
                                />
                            </div>
                            <div className="w-32 space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Category</Label>
                                <Input
                                    className="h-11 rounded-2xl border-gray-100 bg-white text-[11px] font-bold shadow-sm"
                                    placeholder="Antibiotic"
                                    value={newMedication.category}
                                    onChange={(e) => setNewMedication({ ...newMedication, category: e.target.value })}
                                />
                            </div>
                            <div className="w-32 space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Form</Label>
                                <select
                                    className="h-11 w-full rounded-2xl border border-gray-100 bg-white text-[11px] font-bold px-3 shadow-sm outline-none"
                                    value={newMedication.dosage_form}
                                    onChange={(e) => setNewMedication({ ...newMedication, dosage_form: e.target.value })}
                                >
                                    <option value="">--</option>
                                    {DOSAGE_FORMS.map(f => (
                                        <option key={f} value={f}>{f}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex-1 min-w-[180px] space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Default Dosage</Label>
                                <Input
                                    className="h-11 rounded-2xl border-gray-100 bg-white text-[11px] font-bold shadow-sm"
                                    placeholder="1 tab 3x/day"
                                    value={newMedication.default_dosage}
                                    onChange={(e) => setNewMedication({ ...newMedication, default_dosage: e.target.value })}
                                />
                            </div>
                            <div className="w-24 space-y-1.5">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Duration</Label>
                                <Input
                                    className="h-11 rounded-2xl border-gray-100 bg-white text-[11px] font-bold shadow-sm text-center"
                                    placeholder="7 days"
                                    value={newMedication.default_duration}
                                    onChange={(e) => setNewMedication({ ...newMedication, default_duration: e.target.value })}
                                />
                            </div>
                            <Button
                                onClick={() => addMutation.mutate(newMedication)}
                                disabled={!newMedication.name || addMutation.isPending}
                                className="h-11 px-8 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-100 transition-all active:scale-95 whitespace-nowrap"
                            >
                                {addMutation.isPending ? <Loader2 className="animate-spin" size={14} /> : 'Add'}
                            </Button>
                        </div>
                    </div>
                </div>

                <DialogFooter className="p-8 bg-slate-50 flex items-center justify-end gap-3 border-t border-gray-100">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        className="h-12 px-8 rounded-2xl border-slate-200 text-slate-500 font-black text-[10px] uppercase tracking-widest hover:bg-white transition-all shadow-sm"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => onOpenChange(false)}
                        className="h-12 px-10 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-100 transition-all active:scale-95"
                    >
                        Confirm & Done
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default MedicationsDialog;
