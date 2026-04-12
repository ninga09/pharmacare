import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    X, Search, ShieldAlert, Calendar,
    Stethoscope, Activity, FileText, Send
} from 'lucide-react';
import {
    Dialog, DialogContent, DialogHeader,
    DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import api from '@/api/axios';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface AddConditionDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    patientId: string | number;
    initialTooth?: string | number;
    editingItem?: any;
}

const SEVERITIES = [
    { value: 'Mild', label: 'Mild', color: '#FFD700', activeBg: 'bg-yellow-50', activeBorder: 'border-yellow-400' },
    { value: 'Moderate', label: 'Moderate', color: '#FF8C00', activeBg: 'bg-orange-50', activeBorder: 'border-orange-400' },
    { value: 'Severe', label: 'Severe', color: '#EF4444', activeBg: 'bg-red-50', activeBorder: 'border-red-400' }
];

export const AddConditionDialog = ({ open, onOpenChange, patientId, initialTooth, editingItem }: AddConditionDialogProps) => {
    const queryClient = useQueryClient();

    // ─── Form State ──────────────────────────────────────────────────────────
    const [toothNumber, setToothNumber] = useState('');
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [diagnosis, setDiagnosis] = useState<any>(null);
    const [manualCondition, setManualCondition] = useState('');
    const [severity, setSeverity] = useState('Moderate');
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (open) {
            if (editingItem) {
                setToothNumber(editingItem.tooth_number?.toString() || '');
                setDate(editingItem.date ? format(new Date(editingItem.date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'));
                setDiagnosis(editingItem.diagnosis_code ? { name: editingItem.diagnosis, code: editingItem.diagnosis_code } : null);
                setManualCondition(editingItem.condition || '');
                setSeverity(editingItem.severity || 'Moderate');
                setNotes(editingItem.notes || '');
            } else {
                setToothNumber(initialTooth?.toString() || '');
                setDate(format(new Date(), 'yyyy-MM-dd'));
                setDiagnosis(null);
                setManualCondition('');
                setSeverity('Moderate');
                setNotes('');
            }
        }
    }, [open, initialTooth, editingItem]);

    const [searchTerm, setSearchTerm] = useState('');

    // ─── Data Fetching ──────────────────────────────────────────────────────────
    const { data: diagnoses } = useQuery({
        queryKey: ['diagnoses'],
        queryFn: () => api.get('/treatments/diagnoses/', { params: { page_size: 1000 } }).then(res => res.data),
        enabled: open
    });

    const diagnosisList = useMemo(() => {
        return Array.isArray(diagnoses) ? diagnoses : (diagnoses?.results || []);
    }, [diagnoses]);

    const filteredDiagnoses = useMemo(() => {
        if (!searchTerm) return diagnosisList;
        const q = searchTerm.toLowerCase();
        return diagnosisList.filter((d: any) =>
            d.name?.toLowerCase().includes(q) ||
            d.code?.toLowerCase().includes(q)
        );
    }, [diagnosisList, searchTerm]);

    // Try to find the full diagnosis object from the list if we only have name/code from editingItem
    useEffect(() => {
        if (editingItem?.diagnosis_code && diagnosisList.length > 0 && !diagnosis?.id) {
            const found = diagnosisList.find((d: any) => d.code === editingItem.diagnosis_code);
            if (found) setDiagnosis(found);
        }
    }, [editingItem, diagnosisList, diagnosis]);

    const mutation = useMutation({
        mutationFn: (payload: any) => {
            if (editingItem) {
                return api.patch(`/treatments/charts/${editingItem.id}/`, payload);
            }
            return api.post('/treatments/charts/', payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['dental-charts', patientId] });
            toast.success(editingItem ? "Dental condition updated" : "Initial dental condition recorded");
            onOpenChange(false);
        },
        onError: (err: any) => {
            const msg = err.response?.data?.error || "Failed to save condition";
            toast.error(msg);
        }
    });

    const handleSave = () => {
        if (!toothNumber) {
            toast.error("Please specify a tooth number");
            return;
        }

        const payload: any = {
            patient: patientId,
            tooth_number: toothNumber,
            condition: manualCondition || diagnosis?.name || 'Condition Not Specified',
            diagnosis: diagnosis?.name,
            diagnosis_code: diagnosis?.code,
            severity,
            notes,
            color: SEVERITIES.find(s => s.value === severity)?.color || '#cbd5e1'
        };

        mutation.mutate(payload);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl p-0 overflow-hidden border-0 shadow-2xl bg-white rounded-[32px] flex flex-col max-h-[90vh]">
                <DialogHeader className="p-8 bg-slate-50 border-b border-gray-100 flex-shrink-0">
                    <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-[#00A8E8] flex items-center justify-center text-white shadow-lg">
                                <ShieldAlert size={24} />
                            </div>
                            <div>
                                <DialogTitle className="text-2xl font-black text-[#0A1B39] tracking-tight">{editingItem ? 'Edit Condition' : 'Add Condition'}</DialogTitle>
                                <DialogDescription className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">
                                    {editingItem ? 'Update tooth clinical status' : "Define patient's initial dental state"}
                                </DialogDescription>
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onOpenChange(false)}
                            className="rounded-xl text-slate-400"
                        >
                            <X size={20} />
                        </Button>
                    </div>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-10 space-y-8 min-h-0">
                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Tooth Number</Label>
                            <Input
                                placeholder="E.g.: 11, 36, 55..."
                                value={toothNumber}
                                onChange={(e) => setToothNumber(e.target.value)}
                                className="h-14 rounded-2xl border-slate-100 bg-slate-50/50 font-black text-sm"
                            />
                        </div>
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Date</Label>
                            <div className="relative">
                                <Calendar className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                <Input
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className="h-14 rounded-2xl pl-14 border-slate-100 bg-slate-50/50 font-black text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Search & Select Diagnosis</Label>
                            <div className="relative">
                                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                <Input
                                    placeholder="Search diagnosis by name or code..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="h-14 rounded-2xl pl-14 border-slate-100 bg-slate-50/50 font-bold text-sm"
                                />
                            </div>
                        </div>

                        <Select
                            onValueChange={(val) => setDiagnosis(diagnosisList.find((d: any) => d.id.toString() === val))}
                            value={diagnosis?.id?.toString() || ''}
                            disabled={!diagnoses && !diagnosisList.length}
                        >
                            <SelectTrigger className="h-14 rounded-2xl border-slate-100 bg-slate-50/50 font-bold text-sm">
                                <SelectValue placeholder={
                                    !diagnoses ? "Loading diagnoses..." :
                                        (searchTerm && filteredDiagnoses.length === 0 ? "No matches found" : "-- Select Diagnosis --")
                                } />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl border-slate-100 bg-white shadow-2xl max-h-[300px]">
                                {filteredDiagnoses.length > 0 ? (
                                    filteredDiagnoses.slice(0, 100).map((d: any) => (
                                        <SelectItem key={d.id} value={d.id.toString()} className="font-bold">
                                            [{d.code}] {d.name}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <div className="p-4 text-center text-xs text-slate-400 font-bold uppercase tracking-widest">
                                        No diagnoses found
                                    </div>
                                )}
                                {filteredDiagnoses.length > 100 && (
                                    <div className="p-2 text-[10px] text-center text-slate-400 font-bold uppercase tracking-wider border-t border-slate-50">
                                        + {filteredDiagnoses.length - 100} more results. Refine search.
                                    </div>
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2.5">
                        <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Or describe condition manually</Label>
                        <Input
                            placeholder="E.g.: Deep cavity, Missing tooth, Fractured crown..."
                            value={manualCondition}
                            onChange={(e) => setManualCondition(e.target.value)}
                            className="h-14 rounded-2xl border-slate-100 bg-slate-50/50 font-bold text-sm"
                        />
                        <p className="text-[9px] text-slate-400 font-medium ml-1">Use this if the condition is not in the diagnosis list</p>
                    </div>

                    <div className="space-y-2.5">
                        <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Severity</Label>
                        <div className="flex gap-4">
                            {SEVERITIES.map((s) => (
                                <button
                                    key={s.value}
                                    type="button"
                                    onClick={() => setSeverity(s.value)}
                                    className={cn(
                                        "flex-1 h-14 rounded-2xl border-2 flex items-center justify-center gap-3 transition-all duration-300",
                                        severity === s.value
                                            ? cn(s.activeBg, s.activeBorder, "scale-105 shadow-md shadow-slate-100")
                                            : "bg-white border-slate-100 text-slate-400"
                                    )}
                                >
                                    <div
                                        className={cn(
                                            "w-2.5 h-2.5 rounded-full",
                                            severity === s.value ? "" : "border border-slate-200"
                                        )}
                                        style={{ backgroundColor: severity === s.value ? s.color : 'transparent' }}
                                    />
                                    <span className="font-black text-[11px] uppercase tracking-wider">{s.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2.5">
                        <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Notes</Label>
                        <Textarea
                            placeholder="Additional observations..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="min-h-[100px] rounded-2xl border-slate-100 bg-slate-50/50 font-bold text-sm resize-none p-5"
                        />
                    </div>
                </div>

                <DialogFooter className="p-8 bg-white border-t border-slate-50 flex items-center justify-between flex-shrink-0">
                    <Button
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        className="rounded-2xl h-14 px-8 font-black uppercase text-[10px] tracking-[0.2em] text-slate-300 hover:text-slate-500"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={mutation.isPending}
                        className="h-14 px-12 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[11px] uppercase tracking-widest shadow-2xl shadow-blue-200/50 flex items-center gap-4 active:scale-95 transition-all"
                    >
                        {mutation.isPending ? <Activity size={20} className="animate-spin" /> : <Send size={20} />}
                        {editingItem ? 'Update Condition' : 'Save Condition'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
