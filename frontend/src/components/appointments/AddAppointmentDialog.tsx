import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import api from '@/api/axios';
import { toast } from 'sonner';
import { Loader2, Calendar as CalendarIcon, Clock, Plus, Save } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

interface AddAppointmentDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    patientId: string | number;
    patientName: string;
}

export const AddAppointmentDialog = ({
    open,
    onOpenChange,
    patientId,
    patientName
}: AddAppointmentDialogProps) => {
    const queryClient = useQueryClient();
    const { user } = useAuthStore();
    const [form, setForm] = useState({
        date: format(new Date(), 'yyyy-MM-dd'),
        time: '09:00',
        duration: '30',
        status: 'SCHEDULED',
        reason: '',
        notes: ''
    });

    const createMutation = useMutation({
        mutationFn: async (data: typeof form) => {
            const start = new Date(`${data.date}T${data.time}:00`);
            const end = new Date(start.getTime() + parseInt(data.duration) * 60000);

            const payload = {
                patient: patientId,
                dentist: user?.id,
                start_time: start.toISOString(),
                end_time: end.toISOString(),
                status: data.status,
                reason: data.reason,
                notes: data.notes
            };

            return api.post('/appointments/', payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-appointments', String(patientId)] });
            queryClient.invalidateQueries({ queryKey: ['appointments'] });
            toast.success("Appointment scheduled successfully");
            onOpenChange(false);
            setForm({
                date: format(new Date(), 'yyyy-MM-dd'),
                time: '09:00',
                duration: '30',
                status: 'SCHEDULED',
                reason: '',
                notes: ''
            });
        },
        onError: (err: any) => {
            console.error("Add Appointment Error:", err.response?.data);
            const data = err.response?.data;
            let msg = "Failed to schedule appointment.";

            if (typeof data === 'string') {
                msg = data;
            } else if (Array.isArray(data)) {
                msg = data[0];
            } else if (typeof data === 'object' && data !== null) {
                const firstKey = Object.keys(data)[0];
                const firstError = data[firstKey];
                if (firstKey === 'non_field_errors') {
                    msg = Array.isArray(firstError) ? firstError[0] : String(firstError);
                } else {
                    msg = Array.isArray(firstError) ? `${firstKey}: ${firstError[0]}` : `${firstKey}: ${String(firstError)}`;
                }
            }
            toast.error(msg);
        }
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl rounded-[32px] border-0 shadow-2xl p-0 overflow-hidden bg-white">
                <div className="p-8 pb-0">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-black text-[#0A1D37] tracking-tight">New Appointment</DialogTitle>
                        <DialogDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                            Schedule clinical session for {patientName}
                        </DialogDescription>
                    </DialogHeader>
                </div>

                <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto scrollbar-hide">
                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Date</Label>
                            <div className="relative">
                                <CalendarIcon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                                <Input
                                    type="date"
                                    value={form.date}
                                    onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
                                    className="h-12 pl-11 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 shadow-sm focus:border-[#00A8E8]/30 transition-all"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Time</Label>
                            <div className="relative">
                                <Clock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
                                <Input
                                    type="time"
                                    value={form.time}
                                    onChange={(e) => setForm(prev => ({ ...prev, time: e.target.value }))}
                                    className="h-12 pl-11 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 shadow-sm focus:border-[#00A8E8]/30 transition-all"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Duration (min)</Label>
                            <select
                                value={form.duration}
                                onChange={(e) => setForm(prev => ({ ...prev, duration: e.target.value }))}
                                className="w-full h-12 px-4 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 shadow-sm outline-none focus:border-[#00A8E8]/30 transition-all text-sm"
                            >
                                <option value="15">15 min</option>
                                <option value="30">30 min</option>
                                <option value="45">45 min</option>
                                <option value="60">60 min</option>
                                <option value="90">90 min</option>
                                <option value="120">120 min</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Status</Label>
                            <select
                                value={form.status}
                                onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value }))}
                                className="w-full h-12 px-4 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 shadow-sm outline-none focus:border-[#00A8E8]/30 transition-all text-sm"
                            >
                                <option value="SCHEDULED">Scheduled</option>
                                <option value="CONFIRMED">Confirmed</option>
                                <option value="ARRIVED">Arrived</option>
                            </select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Reason</Label>
                        <Input
                            value={form.reason}
                            onChange={(e) => setForm(prev => ({ ...prev, reason: e.target.value }))}
                            placeholder="Consultation, scaling, etc..."
                            className="h-12 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 shadow-sm focus:border-[#00A8E8]/30 transition-all"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest ml-1">Notes</Label>
                        <textarea
                            value={form.notes}
                            onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                            placeholder="Additional clinical notes..."
                            rows={3}
                            className="w-full p-4 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 placeholder:text-slate-300 shadow-sm outline-none focus:border-[#00A8E8]/30 transition-all resize-none"
                        />
                    </div>
                </div>

                <div className="p-8 pt-4 border-t border-slate-50 flex justify-end gap-3 bg-slate-50/50">
                    <Button
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        className="h-12 px-8 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-all"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => createMutation.mutate(form)}
                        disabled={createMutation.isPending}
                        className="h-12 px-10 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-xl shadow-blue-100 transition-all active:scale-95"
                    >
                        {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={16} />}
                        Save
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};