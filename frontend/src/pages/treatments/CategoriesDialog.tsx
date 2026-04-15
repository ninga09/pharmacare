import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    X, Check, Trash2, Plus, Layers,
    Search, AlertCircle, Info, Activity
} from 'lucide-react';
import {
    Dialog, DialogContent, DialogHeader,
    DialogTitle, DialogFooter, DialogClose, DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import api from '@/api/axios';
import { toast } from 'sonner';

interface CategoriesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const CategoriesDialog = ({ open, onOpenChange }: CategoriesDialogProps) => {
    const queryClient = useQueryClient();
    const [newCategory, setNewCategory] = useState({
        name: '',
        description: ''
    });

    const { data: categories, isLoading } = useQuery({
        queryKey: ['procedure-categories'],
        queryFn: async () => {
            const response = await api.get('treatments/categories/');
            return response.data;
        },
        enabled: open
    });

    const addMutation = useMutation({
        mutationFn: (data: any) => api.post('treatments/categories/', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['procedure-categories'] });
            setNewCategory({ name: '', description: '' });
            toast.success('Category added');
        }
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }: { id: number; data: any }) =>
            api.patch(`treatments/categories/${id}/`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['procedure-categories'] });
            toast.success('Category updated');
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.delete(`treatments/categories/${id}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['procedure-categories'] });
            toast.success('Category removed');
        }
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col rounded-[40px] p-0 overflow-hidden border-0 shadow-2xl bg-white">
                <DialogHeader className="p-8 pb-4 border-b border-gray-100 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-500">
                            <Layers size={20} />
                        </div>
                        <div>
                            <DialogTitle className="text-xl font-black text-[#0A1B39] tracking-tight">Manage Categories</DialogTitle>
                            <DialogDescription className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Procedural organization</DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-8 space-y-6">
                    <p className="text-xs font-bold text-slate-500">
                        Manage the available categories to organize your procedures.
                    </p>

                    <div className="max-h-[40vh] overflow-y-auto rounded-3xl border border-gray-100 overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-slate-50/50 sticky top-0 z-10">
                                <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100">
                                    <th className="px-8 py-5 text-left">Category Name</th>
                                    <th className="px-8 py-5 text-left">Description</th>
                                    <th className="px-8 py-5 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {isLoading ? (
                                    <tr><td colSpan={3} className="p-12 text-center animate-pulse font-black text-slate-200 uppercase tracking-widest text-xs">Loading categories...</td></tr>
                                ) : categories?.map((cat: any) => (
                                    <tr key={cat.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <td className="px-8 py-4">
                                            <Input
                                                className="h-11 rounded-2xl border-slate-200 bg-white shadow-sm font-black text-xs uppercase tracking-tight w-full"
                                                defaultValue={cat.name}
                                                onBlur={(e) => {
                                                    if (e.target.value !== cat.name)
                                                        updateMutation.mutate({ id: cat.id, data: { name: e.target.value } });
                                                }}
                                            />
                                        </td>
                                        <td className="px-8 py-4">
                                            <Input
                                                className="h-11 rounded-2xl border-slate-200 bg-white shadow-sm text-xs font-medium w-full"
                                                defaultValue={cat.description}
                                                onBlur={(e) => {
                                                    if (e.target.value !== cat.description)
                                                        updateMutation.mutate({ id: cat.id, data: { description: e.target.value } });
                                                }}
                                            />
                                        </td>
                                        <td className="px-8 py-4 text-center">
                                            <div className="flex flex-col gap-2 items-center">
                                                <Button
                                                    variant="ghost" size="icon"
                                                    className="h-9 w-9 rounded-xl bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-100"
                                                >
                                                    <Check size={16} strokeWidth={3} />
                                                </Button>
                                                <Button
                                                    variant="ghost" size="icon"
                                                    className="h-9 w-9 rounded-xl bg-white border border-rose-100 text-rose-500 hover:bg-rose-50 transition-all"
                                                    onClick={() => { if (window.confirm('Remove this category and its mappings?')) deleteMutation.mutate(cat.id); }}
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

                    <div className="space-y-4 pt-4 border-t border-gray-100">
                        <div className="flex items-center gap-2">
                            <Plus size={16} className="text-indigo-500" />
                            <h3 className="text-[11px] font-black uppercase text-[#0A1B39] tracking-widest">Add a new category</h3>
                        </div>
                        <div className="grid grid-cols-12 gap-3">
                            <div className="col-span-4 space-y-1">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Category name</Label>
                                <Input
                                    className="h-11 rounded-2xl border-gray-100 bg-slate-50 font-black text-xs uppercase"
                                    placeholder="Ex: Surgery"
                                    value={newCategory.name}
                                    onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                                />
                            </div>
                            <div className="col-span-6 space-y-1">
                                <Label className="text-[9px] font-black uppercase text-gray-400 tracking-widest ml-1">Description (optional)</Label>
                                <Input
                                    className="h-11 rounded-2xl border-gray-100 bg-slate-50 text-xs"
                                    placeholder="Brief description..."
                                    value={newCategory.description}
                                    onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                                />
                            </div>
                            <div className="col-span-2 flex items-end">
                                <Button
                                    onClick={() => addMutation.mutate(newCategory)}
                                    disabled={!newCategory.name || addMutation.isPending}
                                    className="w-full h-11 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-100"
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

export default CategoriesDialog;
