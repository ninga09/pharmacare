import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus, X, Search, CheckCircle2, Trash2, Calendar,
    Stethoscope, Activity, Hash, DollarSign, ListTodo, Layers,
    Loader2
} from 'lucide-react';
import {
    Dialog, DialogContent, DialogHeader,
    DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select, SelectContent, SelectItem,
    SelectTrigger, SelectValue
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import api from '@/api/axios';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface AddProcedureDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    patientId: string | number;
    initialTeeth?: number[];
    dentalHistory?: any[];
    editingItem?: any;
}

const AddProcedureDialog = ({ open, onOpenChange, patientId, initialTeeth = [], dentalHistory = [], editingItem }: AddProcedureDialogProps) => {
    const queryClient = useQueryClient();

    // ─── Session State ──────────────────────────────────────────────────────────
    const [sessionProcedures, setSessionProcedures] = useState<any[]>([]);
    const [dentition, setDentition] = useState<'ADULT' | 'CHILD'>('ADULT');

    // ─── Form State (Current Item being edited) ─────────────────────────────────
    const [currentProcedure, setCurrentProcedure] = useState<any>(null);
    const [currentDiagnosis, setCurrentDiagnosis] = useState<any>(null);
    const [selectedTeeth, setSelectedTeeth] = useState<number[]>(initialTeeth);
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [status, setStatus] = useState('Completed');
    const [price, setPrice] = useState('');
    const [unitPrice, setUnitPrice] = useState(0);
    const [notes, setNotes] = useState('');

    const [procedureSearch, setProcedureSearch] = useState('');
    const [diagnosisSearch, setDiagnosisSearch] = useState('');

    // ─── Data Fetching ──────────────────────────────────────────────────────────
    const { data: proceduresData } = useQuery({
        queryKey: ['procedures'],
        queryFn: () => api.get('/treatments/procedures/', { params: { page_size: 1000 } }).then(res => res.data),
        enabled: open
    });

    const procedures = Array.isArray(proceduresData) ? proceduresData : (proceduresData?.results || []);

    const { data: diagnosesData } = useQuery({
        queryKey: ['diagnoses'],
        queryFn: () => api.get('/treatments/diagnoses/', { params: { page_size: 1000 } }).then(res => res.data),
        enabled: open
    });

    const diagnoses = Array.isArray(diagnosesData) ? diagnosesData : (diagnosesData?.results || []);

    useEffect(() => {
        if (open) {
            if (editingItem) {
                // Pre-fill for edit
                // We need to find the full procedure and diagnosis objects from the lists
                const proc = procedures.find((p: any) => p.code === editingItem.procedure_code || p.name === editingItem.procedure_name);
                setCurrentProcedure(proc || { id: editingItem.procedure, name: editingItem.procedure_name, code: editingItem.procedure_code });

                const diag = diagnoses.find((d: any) => d.name === editingItem.diagnosis || d.code === editingItem.diagnosis_code);
                setCurrentDiagnosis(diag || (editingItem.diagnosis ? { name: editingItem.diagnosis } : null));

                const teethArr = editingItem.tooth_number ? editingItem.tooth_number.split(',').map((n: string) => parseInt(n.trim())).filter((n: number) => !isNaN(n)) : [];
                setSelectedTeeth(teethArr);

                setDate(editingItem.created || format(new Date(), 'yyyy-MM-dd'));
                setStatus(editingItem.status || 'Proposed');
                setPrice(editingItem.cost?.toString() || '');
                setUnitPrice(proc?.price_kes || (editingItem.cost / (teethArr.length || 1)));
                setNotes(editingItem.notes || '');
            } else {
                setSelectedTeeth(initialTeeth);
                setCurrentProcedure(null);
                setCurrentDiagnosis(null);
                setPrice('');
                setUnitPrice(0);
                setNotes('');
                setStatus('Completed');
                setDate(format(new Date(), 'yyyy-MM-dd'));
            }
        }
    }, [open, initialTeeth, editingItem, procedures, diagnoses]);

    const toggleToothSelection = (num: number) => {
        setSelectedTeeth(prev => {
            const next = prev.includes(num) ? prev.filter(n => n !== num) : [...prev, num];
            // Auto-update price based on multiplier
            if (unitPrice > 0) {
                const multiplier = next.length > 0 ? next.length : 1;
                setPrice((unitPrice * multiplier).toString());
            }
            return next;
        });
    };

    const filteredProcedures = useMemo(() => {
        if (!procedureSearch) return procedures;
        const q = procedureSearch.toLowerCase();
        return procedures.filter((p: any) =>
            p.name?.toLowerCase().includes(q) ||
            p.code?.toLowerCase().includes(q)
        );
    }, [procedures, procedureSearch]);

    const filteredDiagnoses = useMemo(() => {
        if (!diagnosisSearch) return diagnoses;
        const q = diagnosisSearch.toLowerCase();
        return diagnoses.filter((d: any) =>
            d.name?.toLowerCase().includes(q) ||
            d.code?.toLowerCase().includes(q)
        );
    }, [diagnoses, diagnosisSearch]);

    const handleProcedureSelect = (procId: string) => {
        const proc = procedures.find((p: any) => String(p.id) === procId);
        if (proc) {
            setCurrentProcedure(proc);
            const basePrice = proc.price_kes || 0;
            setUnitPrice(basePrice);
            const multiplier = selectedTeeth.length > 0 ? selectedTeeth.length : 1;
            setPrice((basePrice * multiplier).toString());
        }
    };

    const handleAddToSession = () => {
        if (!currentProcedure) {
            toast.error("Please select a procedure type");
            return;
        }

        const newItem = {
            id: Date.now(),
            procedure: currentProcedure,
            diagnosis: currentDiagnosis,
            teeth: [...selectedTeeth],
            date,
            status,
            price: parseFloat(price || '0'),
            notes
        };

        setSessionProcedures([...sessionProcedures, newItem]);
        setCurrentProcedure(null);
        setCurrentDiagnosis(null);
        setPrice('');
        setNotes('');
        setProcedureSearch('');
        setDiagnosisSearch('');
        toast.success("Added to current session");
    };

    const removeFromSession = (id: number) => {
        setSessionProcedures(sessionProcedures.filter(p => p.id !== id));
    };

    const submitMutation = useMutation({
        mutationFn: async () => {
            if (editingItem) {
                const payload = {
                    procedure: currentProcedure?.id,
                    diagnosis: currentDiagnosis?.name || currentDiagnosis,
                    diagnosis_code: currentDiagnosis?.code,
                    tooth_number: selectedTeeth.join(','),
                    cost: parseFloat(price || '0'),
                    date: date,
                    status: status,
                    notes: notes
                };
                return api.patch(`/treatments/plan-items/${editingItem.id}/`, payload);
            } else {
                const payload = {
                    patient: patientId,
                    procedures: sessionProcedures.map(p => ({
                        procedure_id: p.procedure.id,
                        diagnosis_id: p.diagnosis?.id,
                        diagnosis_name: p.diagnosis?.name,
                        tooth_numbers: p.teeth,
                        price: p.price,
                        date: p.date,
                        status: p.status,
                        notes: p.notes
                    }))
                };
                return api.post(`/patients/${patientId}/bulk-procedures/`, payload);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-invoices', patientId] });
            queryClient.invalidateQueries({ queryKey: ['treatment-plans', patientId] });
            queryClient.invalidateQueries({ queryKey: ['dental-charts', patientId] });
            toast.success(editingItem ? "Procedure updated successfully" : "Clinical session submitted successfully");
            setSessionProcedures([]);
            onOpenChange(false);
        },
        onError: () => toast.error(editingItem ? "Failed to update procedure" : "Failed to submit session")
    });

    const sessionTotal = sessionProcedures.reduce((acc, p) => acc + p.price, 0);

    const ADULT_TEETH = {
        ur: [18, 17, 16, 15, 14, 13, 12, 11],
        ul: [21, 22, 23, 24, 25, 26, 27, 28],
        lr: [48, 47, 46, 45, 44, 43, 42, 41],
        ll: [31, 32, 33, 34, 35, 36, 37, 38]
    };

    const CHILD_TEETH = {
        ur: [55, 54, 53, 52, 51],
        ul: [61, 62, 63, 64, 65],
        lr: [85, 84, 83, 82, 81],
        ll: [71, 72, 73, 74, 75]
    };

    const teeth = dentition === 'ADULT' ? ADULT_TEETH : CHILD_TEETH;

    const ToothBox = ({ num }: { num: number }) => {
        const isSelected = selectedTeeth.includes(num);
        return (
            <button
                type="button"
                onClick={() => toggleToothSelection(num)}
                className={cn(
                    "w-9 h-9 rounded-md border flex items-center justify-center text-[10px] font-bold transition-all",
                    isSelected
                        ? "bg-[#0A1B39] text-white border-[#0A1B39]"
                        : "bg-white text-slate-500 border-slate-200 hover:border-blue-400 hover:text-blue-500"
                )}
            >
                {num}
            </button>
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl p-0 overflow-hidden border-0 shadow-2xl bg-white rounded-[32px]">
                <DialogHeader className="p-8 bg-white border-b border-gray-100 flex flex-row items-center justify-between">
                    <div>
                        <DialogTitle className="text-xl font-bold text-[#0A1B39] tracking-tight">Add Procedure</DialogTitle>
                        <DialogDescription className="text-[10px] font-medium text-slate-400 mt-1">Record dental procedures and initiate patient billing.</DialogDescription>
                    </div>
                </DialogHeader>

                <div className="flex flex-col h-[80vh]">
                    <div className="flex-1 overflow-y-auto p-10 space-y-10 custom-scrollbar">

                        {/* 1. Top Form Section */}
                        <div className="grid grid-cols-2 gap-x-8 gap-y-10">
                            <div className="space-y-4">
                                <Label className="text-xs font-bold text-slate-600">Procedure Type</Label>
                                <div className="space-y-3">
                                    <div className="relative">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                                        <Input
                                            placeholder="Search for a procedure..."
                                            value={procedureSearch}
                                            onChange={(e) => setProcedureSearch(e.target.value)}
                                            className="h-12 rounded-xl pl-12 border-slate-200 bg-white font-medium text-sm focus:border-blue-400 transition-all"
                                        />
                                    </div>
                                    <Select onValueChange={handleProcedureSelect} value={currentProcedure?.id?.toString() || ''}>
                                        <SelectTrigger className="h-12 rounded-xl border-slate-200 bg-white font-medium text-sm">
                                            <SelectValue placeholder="-- Choose procedure --" />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-slate-100 bg-white shadow-2xl max-h-80">
                                            {filteredProcedures.slice(0, 50).map((p: any) => (
                                                <SelectItem key={p.id} value={p.id.toString()} className="font-medium text-sm">
                                                    {p.name} ({p.code}) - {p.price_kes.toLocaleString()} Ksh
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <Label className="text-xs font-bold text-slate-600">Date</Label>
                                <div className="relative">
                                    <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                    <Input
                                        type="date"
                                        value={date}
                                        onChange={(e) => setDate(e.target.value)}
                                        className="h-12 rounded-xl border-slate-200 bg-white font-medium text-sm"
                                    />
                                </div>
                            </div>

                            <div className="col-span-2 space-y-4">
                                <Label className="text-xs font-bold text-slate-600">Diagnosis</Label>
                                <div className="space-y-3">
                                    <div className="relative">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                                        <Input
                                            placeholder="Search for a diagnosis..."
                                            value={diagnosisSearch}
                                            onChange={(e) => setDiagnosisSearch(e.target.value)}
                                            className="h-12 rounded-xl pl-12 border-slate-200 bg-white font-medium text-sm"
                                        />
                                    </div>
                                    <Select onValueChange={(val) => setCurrentDiagnosis(diagnoses.find((d: any) => d.id.toString() === val))} value={currentDiagnosis?.id?.toString() || ''}>
                                        <SelectTrigger className="h-12 rounded-xl border-slate-200 bg-white font-medium text-sm">
                                            <SelectValue placeholder="-- Choose diagnosis --" />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-slate-100 bg-white shadow-2xl max-h-60">
                                            {filteredDiagnoses.slice(0, 50).map((d: any) => (
                                                <SelectItem key={d.id} value={d.id.toString()} className="font-medium text-sm">
                                                    {d.code} — {d.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <p className="text-[10px] font-medium text-slate-400">
                                        Select the diagnosis associated with this procedure. Manage diagnoses from the <span className="text-[#00A8E8] cursor-pointer hover:underline">Treatment Catalog</span>.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* 2. Tooth Picker Section */}
                        <div className="space-y-6 pt-6">
                            <Label className="text-[13px] font-bold text-[#0A1B39]">Affected Tooth/Teeth</Label>
                            <div className="bg-[#F8FAFC] rounded-[24px] p-10 border border-slate-100 relative group">
                                <p className="text-[10px] text-slate-400 font-medium absolute top-4 left-6 italic">(Click on teeth to select them (multiple selection allowed))</p>

                                <div className="flex flex-col items-center gap-8">
                                    <div className="inline-flex bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
                                        <button onClick={() => setDentition('ADULT')} className={cn("px-6 py-2 text-[10px] font-bold uppercase tracking-wider transition-colors", dentition === 'ADULT' ? "bg-[#0A1B39] text-white" : "bg-white text-slate-400")}>Adult</button>
                                        <button onClick={() => setDentition('CHILD')} className={cn("px-6 py-2 text-[10px] font-bold uppercase tracking-wider transition-colors border-l", dentition === 'CHILD' ? "bg-[#0A1B39] text-white" : "bg-white text-slate-400")}>Child</button>
                                    </div>

                                    <div className="space-y-4">
                                        {/* Maxillary */}
                                        <div className="flex items-center gap-4">
                                            <div className="flex gap-1.5">{teeth.ur.map(n => <ToothBox key={n} num={n} />)}</div>
                                            <div className="w-px h-10 bg-rose-200" />
                                            <div className="flex gap-1.5">{teeth.ul.map(n => <ToothBox key={n} num={n} />)}</div>
                                        </div>
                                        {/* Mandibular */}
                                        <div className="flex items-center gap-4">
                                            <div className="flex gap-1.5">{teeth.lr.map(n => <ToothBox key={n} num={n} />)}</div>
                                            <div className="w-px h-10 bg-rose-200" />
                                            <div className="flex gap-1.5">{teeth.ll.map(n => <ToothBox key={n} num={n} />)}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="px-2">
                                <p className="text-[11px] font-bold text-[#0A1B39]">Selected: <span className="text-[#00A8E8]">{selectedTeeth.length > 0 ? selectedTeeth.sort((a, b) => a - b).join(', ') : 'None'}</span> ({selectedTeeth.length} tooth/teeth)</p>
                            </div>
                        </div>

                        {/* 3. Financial Info Area */}
                        <div className="bg-[#F5F9F9] border border-[#D1E7E7] rounded-3xl p-10 grid grid-cols-3 gap-10">
                            <div className="space-y-4">
                                <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Code</Label>
                                <div className="text-lg font-black text-[#003B73] tracking-tight">{currentProcedure?.code || "—"}</div>
                            </div>
                            <div className="space-y-4">
                                <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Unit Price</Label>
                                <div className="text-lg font-black text-[#003B73] tracking-tight">{unitPrice.toLocaleString()} Ksh</div>
                            </div>
                            <div className="space-y-4">
                                <Label className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Total Price</Label>
                                <Input value={price} onChange={(e) => setPrice(e.target.value)} className="h-12 px-6 rounded-xl bg-white border-slate-200 font-bold text-lg text-[#0A1B39]" />
                            </div>
                        </div>

                        {/* 4. Status & Notes Area */}
                        <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-4">
                                <Label className="text-xs font-bold text-slate-600">Status</Label>
                                <Select value={status} onValueChange={setStatus}>
                                    <SelectTrigger className="h-12 rounded-xl border-slate-200 bg-white font-medium text-sm">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl bg-white border-slate-100">
                                        <SelectItem value="Completed">Completed</SelectItem>
                                        <SelectItem value="Proposed">Proposed</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-4">
                                <Label className="text-xs font-bold text-slate-600">Notes</Label>
                                <Input placeholder="Optional notes" className="h-12 rounded-xl border-slate-200 bg-white font-medium text-sm focus:border-blue-300" value={notes} onChange={(e) => setNotes(e.target.value)} />
                            </div>
                        </div>

                        {/* 5. Session Ledger Area */}
                        {!editingItem && (
                            <div className="rounded-[20px] overflow-hidden border border-slate-100 bg-white shadow-sm transition-all duration-300">
                                <div className="bg-[#0A4B4B] p-4 flex items-center justify-between text-white">
                                    <div className="flex items-center gap-3">
                                        <Layers size={16} className="text-[#FFB800]" />
                                        <h3 className="text-xs font-bold uppercase tracking-wider">Current Session</h3>
                                    </div>
                                    <Badge className="bg-white/10 text-white border-0 font-bold text-[10px] px-2.5 py-1 rounded-full">{sessionProcedures.length}</Badge>
                                </div>

                                <div className="min-h-[100px] flex flex-col">
                                    {sessionProcedures.length > 0 ? (
                                        <div className="divide-y divide-slate-50">
                                            {sessionProcedures.map((p) => (
                                                <div key={p.id} className="p-5 flex items-center justify-between group hover:bg-slate-50/50">
                                                    <div className="space-y-1">
                                                        <p className="text-sm font-bold text-[#0A1B39] uppercase">{p.procedure.name} ({p.procedure.code})</p>
                                                        <p className="text-[10px] font-bold text-slate-400 flex items-center gap-2">
                                                            <span>Teeth: {p.teeth.length > 0 ? p.teeth.join(', ') : 'Global'}</span>
                                                            <span className="opacity-30">|</span>
                                                            <span className="text-[#00A8E8]">{p.diagnosis?.code} — {p.diagnosis?.name || 'No Diagnosis'}</span>
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-5">
                                                        <p className="text-sm font-black text-[#0A1B39]">{p.price.toLocaleString()} Ksh</p>
                                                        <button onClick={() => removeFromSession(p.id)} className="text-rose-400 hover:text-rose-600 p-2 transition-colors"><Trash2 size={16} /></button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="flex-1 flex items-center justify-center p-12 italic text-slate-300 text-xs">No procedures added to the session</div>
                                    )}
                                    <div className="bg-[#F0F8F8] p-5 flex items-center justify-between border-t border-slate-100">
                                        <span className="text-xs font-bold text-[#0A4B4B]">Session Total:</span>
                                        <div className="text-lg font-black text-[#0A4B4B]">{sessionTotal.toLocaleString()} Ksh</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="p-8 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between flex-shrink-0">
                        <Button variant="ghost" onClick={() => onOpenChange(false)} className="rounded-xl h-12 px-8 font-bold text-slate-400 hover:text-slate-600 transition-colors">Cancel</Button>
                        <div className="flex items-center gap-3">
                            {!editingItem && <Button onClick={handleAddToSession} className="h-12 px-8 rounded-xl bg-white border border-[#00A8E8] text-[#00A8E8] hover:bg-blue-50 font-bold text-sm shadow-sm transition-all flex items-center gap-2"><Plus size={18} /> Add to Session</Button>}
                            <Button disabled={(!editingItem && sessionProcedures.length === 0) || submitMutation.isPending} onClick={() => submitMutation.mutate()} className="h-12 px-10 rounded-xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-bold text-sm shadow-lg shadow-blue-200 transition-all">
                                {submitMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : (editingItem ? "Update Procedure" : "Submit Session")}
                            </Button>
                        </div>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default AddProcedureDialog;
