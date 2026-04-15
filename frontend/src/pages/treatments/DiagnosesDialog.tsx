import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    X, Check, Trash2, Plus, Stethoscope,
    Info, Activity, Search, AlertCircle
} from 'lucide-react';
import {
    Dialog, DialogContent, DialogHeader,
    DialogTitle, DialogFooter, DialogClose, DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import api from '@/api/axios';
import { toast } from 'sonner';

interface DiagnosesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const DiagnosesDialog = ({ open, onOpenChange }: DiagnosesDialogProps) => {
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [newDiagnosis, setNewDiagnosis] = useState({
        code: '',
        name: '',
        category: '',
        description: ''
    });

    const { data: diagnoses, isLoading } = useQuery({
        queryKey: ['diagnoses'],
        queryFn: async () => {
            const response = await api.get('treatments/diagnoses/');
            return response.data;
        },
        enabled: open
    });

    const addMutation = useMutation({
        mutationFn: (data: any) => api.post('treatments/diagnoses/', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['diagnoses'] });
            setNewDiagnosis({ code: '', name: '', category: '', description: '' });
            toast.success('Diagnosis added successfully');
        },
        onError: (err: any) => {
            const data = err.response?.data;
            if (data?.code) {
                toast.error(`Error: The code "${newDiagnosis.code}" already exists in the registry.`);
            } else {
                toast.error('Failed to register diagnosis. Please check fields.');
            }
        }
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }: { id: number; data: any }) =>
            api.patch(`treatments/diagnoses/${id}/`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['diagnoses'] });
            toast.success('Diagnosis updated');
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.delete(`treatments/diagnoses/${id}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['diagnoses'] });
            toast.success('Diagnosis removed');
        }
    });

    const filteredDiagnoses = diagnoses?.filter((d: any) =>
    (d.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.category?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col rounded-[40px] p-0 overflow-hidden border-0 shadow-2xl bg-white">
                <DialogHeader className="p-8 pb-4 border-b border-gray-100 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500">
                            <Stethoscope size={20} />
                        </div>
                        <div>
                            <DialogTitle className="text-xl font-black text-[#0A1B39] tracking-tight">Manage Diagnoses</DialogTitle>
                            <DialogDescription className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Clinical Condition Registry</DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-8 space-y-6">
                    <p className="text-xs font-bold text-slate-500">
                        Diagnoses can be selected when adding a procedure to a patient.
                    </p>

                    {/* Table View */}
                    <div className="max-h-[45vh] overflow-y-auto rounded-2xl border border-gray-100 overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-slate-50/50 sticky top-0 z-10">
                                <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100">
                                    <th className="px-6 py-4 text-left">Code</th>
                                    <th className="px-6 py-4 text-left">Name</th>
                                    <th className="px-6 py-4 text-left">Category</th>
                                    <th className="px-6 py-4 text-left">Description</th>
                                    <th className="px-6 py-4 text-center">Active</th>
                                    <th className="px-6 py-4 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {isLoading ? (
                                    <tr><td colSpan={6} className="p-8 text-center animate-pulse font-black text-slate-300 uppercase tracking-widest text-xs">Synchronizing conditions...</td></tr>
                                ) : filteredDiagnoses?.map((diag: any) => (
                                    <tr key={diag.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <td className="px-4 py-3">
                                            <Input
                                                className="h-10 rounded-xl border-slate-200 bg-white shadow-sm font-mono text-[11px] font-bold w-full"
                                                defaultValue={diag.code}
                                                onBlur={(e) => {
                                                    if (e.target.value !== diag.code)
                                                        updateMutation.mutate({ id: diag.id, data: { code: e.target.value } });
                                                }}
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Input
                                                className="h-10 rounded-xl border-slate-200 bg-white shadow-sm text-xs font-bold w-full"
                                                defaultValue={diag.name}
                                                onBlur={(e) => {
                                                    if (e.target.value !== diag.name)
                                                        updateMutation.mutate({ id: diag.id, data: { name: e.target.value } });
                                                }}
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Input
                                                className="h-10 rounded-xl border-slate-200 bg-white shadow-sm text-xs font-bold w-full"
                                                defaultValue={diag.category}
                                                placeholder="Ex: Carious"
                                                onBlur={(e) => {
                                                    if (e.target.value !== diag.category)
                                                        updateMutation.mutate({ id: diag.id, data: { category: e.target.value } });
                                                }}
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Input
                                                className="h-10 rounded-xl border-slate-200 bg-white shadow-sm text-[11px] w-full"
                                                defaultValue={diag.description}
                                                onBlur={(e) => {
                                                    if (e.target.value !== diag.description)
                                                        updateMutation.mutate({ id: diag.id, data: { description: e.target.value } });
                                                }}
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Checkbox
                                                checked={diag.is_active}
                                                onCheckedChange={(checked) =>
                                                    updateMutation.mutate({ id: diag.id, data: { is_active: checked } })
                                                }
                                                className="mt-1"
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <div className="flex flex-col gap-1 items-center">
                                                <Button
                                                    variant="ghost" size="icon"
                                                    className="h-8 w-8 rounded-lg bg-blue-500 hover:bg-blue-600 text-white shadow-sm"
                                                    onClick={() => { toast.info('Auto-sync enabled'); }}
                                                >
                                                    <Check size={14} strokeWidth={3} />
                                                </Button>
                                                <Button
                                                    variant="ghost" size="icon"
                                                    className="h-8 w-8 rounded-lg bg-white border border-rose-100 text-rose-500 hover:bg-rose-50"
                                                    onClick={() => { if (window.confirm('Delete this diagnosis?')) deleteMutation.mutate(diag.id); }}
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

                    {/* Add Component */}
                    <div className="space-y-4 pt-4 border-t border-gray-100">
                        <div className="flex items-center gap-2">
                            <Plus size={16} className="text-blue-500" />
                            <h3 className="text-[11px] font-black uppercase text-[#0A1B39] tracking-widest">Add a new diagnosis</h3>
                        </div>
                        <div className="grid grid-cols-5 gap-3">
                            <div className="space-y-1">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Code</Label>
                                <Input
                                    className="h-10 rounded-xl border-gray-100 bg-slate-50 font-mono text-[11px] font-bold"
                                    placeholder="C01"
                                    value={newDiagnosis.code}
                                    onChange={(e) => setNewDiagnosis({ ...newDiagnosis, code: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Name</Label>
                                <Input
                                    className="h-10 rounded-xl border-gray-100 bg-slate-50 text-[11px] font-bold"
                                    placeholder="Diagnosis name"
                                    value={newDiagnosis.name}
                                    onChange={(e) => setNewDiagnosis({ ...newDiagnosis, name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Category</Label>
                                <Input
                                    className="h-10 rounded-xl border-gray-100 bg-slate-50 text-[11px] font-bold"
                                    placeholder="Ex: Carious"
                                    value={newDiagnosis.category}
                                    onChange={(e) => setNewDiagnosis({ ...newDiagnosis, category: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Description</Label>
                                <Input
                                    className="h-10 rounded-xl border-gray-100 bg-slate-50 text-[11px]"
                                    placeholder="Description (optional)"
                                    value={newDiagnosis.description}
                                    onChange={(e) => setNewDiagnosis({ ...newDiagnosis, description: e.target.value })}
                                />
                            </div>
                            <div className="flex items-end">
                                <Button
                                    onClick={() => addMutation.mutate(newDiagnosis)}
                                    disabled={!newDiagnosis.code || !newDiagnosis.name || addMutation.isPending}
                                    className="w-full h-10 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-black text-[10px] uppercase tracking-widest shadow-lg shadow-blue-100"
                                >
                                    Add
                                </Button>
                            </div>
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

export default DiagnosesDialog;
