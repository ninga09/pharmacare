import React, { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import {
    format,
    startOfWeek,
    addDays,
    subDays,
    addWeeks,
    subWeeks,
    addMonths,
    subMonths,
    eachDayOfInterval,
    startOfMonth,
    endOfMonth,
    isSameDay,
    isSameMonth,
    isPast,
} from 'date-fns'
import {
    Calendar as CalendarIcon,
    Plus,
    ChevronLeft,
    ChevronRight,
    Search,
    Clock,
    CheckCircle2,
    MoreVertical,
    Edit3,
    Check,
    X,
    MessageCircle,
    Slash,
    Trash2,
    Heart,
    MessageSquare,
    User,
    UserCheck,
    BellOff,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog"
import api from '@/api/axios'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { toast } from 'sonner'

// ── Status helpers ─────────────────────────────────────────────────────────────
const STATUS_STYLES: Record<string, string> = {
    SCHEDULED: 'bg-gray-50 text-gray-500 border-gray-200',
    CONFIRMED: 'bg-blue-50 text-[#00A8E8] border-blue-100',
    ARRIVED: 'bg-amber-50 text-amber-600 border-amber-200',
    IN_PROGRESS: 'bg-purple-50 text-purple-600 border-purple-200',
    COMPLETED: 'bg-green-50 text-green-600 border-green-100',
    CANCELLED: 'bg-red-50 text-red-500 border-red-100',
    NO_SHOW: 'bg-rose-50 text-rose-600 border-rose-200',
}
const STATUS_LABELS: Record<string, string> = {
    SCHEDULED: 'Scheduled',
    CONFIRMED: 'Confirmed',
    ARRIVED: 'Waiting',
    IN_PROGRESS: 'In Progress',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
    NO_SHOW: 'No Show',
}

/** Returns the effective display status — auto-promotes SCHEDULED → NO_SHOW when past due */
function effectiveStatus(appt: any): string {
    if (appt.status !== 'SCHEDULED') return appt.status
    if (isPast(new Date(appt.end_time || appt.start_time))) return 'NO_SHOW'
    return 'SCHEDULED'
}

// ── Component ──────────────────────────────────────────────────────────────────
const AppointmentsPage = () => {
    const queryClient = useQueryClient()
    const { user } = useAuthStore()
    const [searchParams, setSearchParams] = useSearchParams()
    const dateInputRef = useRef<HTMLInputElement>(null)

    const [view, setView] = useState('Day')
    const [currentDate, setCurrentDate] = useState(new Date())

    const [isNewApptOpen, setIsNewApptOpen] = useState(false)
    const [isEditApptOpen, setIsEditApptOpen] = useState(false)
    const [isSmsOpen, setIsSmsOpen] = useState(false)
    const [activeAppt, setActiveAppt] = useState<any>(null)
    const [openActionMenu, setOpenActionMenu] = useState<number | null>(null)

    const [patientSearch, setPatientSearch] = useState('')
    const [selectedPatient, setSelectedPatient] = useState<any>(null)
    const [smsMessage, setSmsMessage] = useState('')
    const [showCreatePatient, setShowCreatePatient] = useState(false)
    const [newPatientForm, setNewPatientForm] = useState({
        first_name: '', last_name: '', phone_number: '', gender: '', date_of_birth: ''
    })

    const [form, setForm] = useState({
        time: '09:00',
        duration: '45',
        status: 'SCHEDULED',
        reason: ''
    })

    // Close action menu on outside click
    useEffect(() => {
        const handler = () => setOpenActionMenu(null)
        document.addEventListener('click', handler)
        return () => document.removeEventListener('click', handler)
    }, [])



    // ── Queries ────────────────────────────────────────────────────────────────
    const { data: searchResults = [] } = useQuery({
        queryKey: ['patient-search', patientSearch],
        queryFn: async () => {
            if (patientSearch.length < 2) return []
            const res = await api.get('patients/', { params: { search: patientSearch } })
            return res.data?.results || []
        },
        enabled: !selectedPatient && patientSearch.length >= 2
    })

    const { data: appointmentsResponse, isLoading } = useQuery({
        queryKey: ['appointments'],
        queryFn: async () => {
            const res = await api.get('appointments/', { params: { page_size: 1000 } })
            return res.data
        }
    })
    const appointments: any[] = appointmentsResponse?.results || (Array.isArray(appointmentsResponse) ? appointmentsResponse : [])

    // ── Mutations ──────────────────────────────────────────────────────────────
    const mutation = useMutation({
        mutationFn: async (data: any) => {
            const patientId = selectedPatient?.id || activeAppt?.patient;
            if (!patientId) {
                throw new Error("Please select a patient first.");
            }

            const dateStr = format(currentDate, 'yyyy-MM-dd')
            const start = new Date(`${dateStr}T${data.time}:00`)
            const end = new Date(start.getTime() + parseInt(data.duration) * 60000)
            const payload = {
                patient: patientId,
                dentist: user?.id,
                start_time: start.toISOString(),
                end_time: end.toISOString(),
                status: data.status,
                reason: data.reason
            }
            console.log("Saving Appointment Payload:", payload);
            if (activeAppt && isEditApptOpen) return api.patch(`appointments/${activeAppt.id}/`, payload)
            return api.post('appointments/', payload)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['appointments'] })
            setIsNewApptOpen(false); setIsEditApptOpen(false)
            setActiveAppt(null); setSelectedPatient(null)
            setForm({ time: '09:00', duration: '45', status: 'SCHEDULED', reason: '' })
            toast.success("Appointment saved successfully")
        },
        onError: (err: any) => {
            console.error("Appointment Save Error:", err.response?.data);
            const data = err.response?.data;
            let msg = "Failed to save appointment.";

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
    })

    const statusMutation = useMutation({
        mutationFn: async ({ id, status, patientId }: { id: number; status: string; patientId?: number }) => {
            await api.patch(`appointments/${id}/`, { status })
            if (status === 'ARRIVED' && patientId) {
                await api.post('appointments/waiting-room/', { patient: patientId, status: 'WAITING' })
            }
        },
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({ queryKey: ['appointments'] })
            if (variables.status === 'ARRIVED') queryClient.invalidateQueries({ queryKey: ['waiting-room'] })
        }
    })

    // ── Effects ────────────────────────────────────────────────────────────────
    // Automated No-Show Sync
    useEffect(() => {
        if (appointments.length === 0) return;
        const overdue = appointments.filter(appt =>
            appt.status === 'SCHEDULED' &&
            isPast(new Date(appt.end_time || appt.start_time))
        );
        if (overdue.length > 0) {
            overdue.forEach(appt => statusMutation.mutate({ id: appt.id, status: 'NO_SHOW' }));
        }
    }, [appointments]);

    // Deep-Linking Logic
    useEffect(() => {
        const patientId = searchParams.get('patientId')
        const patientName = searchParams.get('patientName')
        const viewParam = searchParams.get('view')
        const dateParam = searchParams.get('date')
        const apptId = searchParams.get('apptId')

        if (viewParam) setView(viewParam)
        if (dateParam) setCurrentDate(new Date(dateParam))

        if (patientId && patientName) {
            setSelectedPatient({ id: parseInt(patientId), first_name: patientName, last_name: '', phone_number: '' })
            setIsNewApptOpen(true)
            setSearchParams({}, { replace: true })
        } else if (apptId && appointments.length > 0) {
            const targetedAppt = appointments.find(a => String(a.id) === apptId)
            if (targetedAppt) {
                openEdit(targetedAppt)
                setSearchParams({}, { replace: true })
            }
        }
    }, [searchParams, appointments.length])



    const createPatientMutation = useMutation({
        mutationFn: async (data: any) => {
            const res = await api.post('patients/', data)
            return res.data
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['patients'] })
            setSelectedPatient(data)
            setShowCreatePatient(false)
            setNewPatientForm({ first_name: '', last_name: '', phone_number: '', gender: '', date_of_birth: '' })
            setPatientSearch('')
            toast.success("Patient registered and selected")
        },
        onError: (err: any) => {
            const msg = err.response?.data ? JSON.stringify(err.response.data) : "Failed to register patient.";
            toast.error(msg);
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => api.delete(`appointments/${id}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['appointments'] })
            setIsEditApptOpen(false); setActiveAppt(null)
        }
    })

    // ── Helpers ────────────────────────────────────────────────────────────────
    const handleSmsSend = () => {
        const phone = activeAppt?.patient_phone || ''
        const text = encodeURIComponent(smsMessage)
        window.open(`https://wa.me/${phone}?text=${text}`, '_blank')
        setIsSmsOpen(false); setSmsMessage('')
    }

    const setTemplate = (type: string) => {
        const name = activeAppt?.patient_name || 'Patient'
        const time = format(new Date(activeAppt?.start_time || new Date()), 'hh:mm a')
        const date = format(new Date(activeAppt?.start_time || new Date()), 'do MMM')
        switch (type) {
            case 'reminder': setSmsMessage(`Hello ${name}, this is a reminder for your appointment on ${date} at ${time}.`); break
            case 'confirmation': setSmsMessage(`Hello ${name}, your appointment for ${date} at ${time} has been confirmed.`); break
            case 'thank': setSmsMessage(`Thank you ${name} for visiting SmileFlow Dental Suite today. We value your feedback.`); break
            default: setSmsMessage('')
        }
    }

    const openEdit = (appt: any) => {
        const start = new Date(appt.start_time)
        const dur = (new Date(appt.end_time).getTime() - start.getTime()) / 60000
        setActiveAppt(appt)
        setForm({ time: format(start, 'HH:mm'), duration: dur.toString(), status: appt.status, reason: appt.reason || '' })
        setSelectedPatient({ id: appt.patient, first_name: appt.patient_name, last_name: '', phone_number: appt.patient_phone || '' })
        setIsEditApptOpen(true)
    }

    /** Navigate to Daily view for a specific date */
    const drillToDay = (day: Date) => {
        setCurrentDate(day)
        setView('Day')
    }

    // ── Action Buttons Row ─────────────────────────────────────────────────────
    const ActionButtons = ({ appt }: { appt: any }) => {
        const eff = effectiveStatus(appt)
        const isWaiting = eff === 'ARRIVED'
        const isNoShow = eff === 'NO_SHOW'

        return (
            <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                {/* Edit — always visible */}
                <button
                    title="Edit"
                    onClick={() => openEdit(appt)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-100 text-gray-400 hover:text-[#00A8E8] hover:border-[#00A8E8]/30 hover:bg-blue-50 transition-all"
                >
                    <Edit3 size={13} />
                </button>

                {/* Send SMS — always visible */}
                <button
                    title="Send SMS / WhatsApp"
                    onClick={() => { setActiveAppt(appt); setIsSmsOpen(true) }}
                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-100 text-gray-400 hover:text-green-600 hover:border-green-200 hover:bg-green-50 transition-all"
                >
                    <MessageCircle size={13} />
                </button>

                {/* ── Remaining actions hidden when patient is in waiting room ── */}
                {!isWaiting && (
                    <>
                        {/* Add to Waiting Room */}
                        <button
                            title="Add to Waiting Room"
                            onClick={() => statusMutation.mutate({ id: appt.id, status: 'ARRIVED', patientId: appt.patient })}
                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#00A8E8] text-white shadow-sm shadow-blue-200 hover:bg-[#0096D1] transition-all"
                        >
                            <Clock size={13} />
                        </button>

                        {/* Confirm */}
                        <button
                            title="Confirm"
                            onClick={() => statusMutation.mutate({ id: appt.id, status: 'CONFIRMED' })}
                            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-100 text-gray-400 hover:text-green-600 hover:border-green-200 hover:bg-green-50 transition-all"
                        >
                            <Check size={13} />
                        </button>

                        {/* Cancel */}
                        <button
                            title="Cancel"
                            onClick={() => statusMutation.mutate({ id: appt.id, status: 'CANCELLED' })}
                            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-100 text-gray-400 hover:text-red-500 hover:border-red-200 hover:bg-red-50 transition-all"
                        >
                            <X size={13} />
                        </button>

                        {/* No Show */}
                        <button
                            title="No Show"
                            onClick={() => statusMutation.mutate({ id: appt.id, status: 'NO_SHOW' })}
                            className={cn(
                                "w-8 h-8 flex items-center justify-center rounded-lg border transition-all",
                                isNoShow
                                    ? "bg-rose-50 border-rose-200 text-rose-500"
                                    : "border-gray-100 text-gray-400 hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50"
                            )}
                        >
                            <BellOff size={13} />
                        </button>

                        {/* Actions (⋮) dropdown */}
                        <div className="relative">
                            <button
                                title="More Actions"
                                onClick={(e) => { e.stopPropagation(); setOpenActionMenu(openActionMenu === appt.id ? null : appt.id) }}
                                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-100 text-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-all"
                            >
                                <MoreVertical size={13} />
                            </button>
                            {openActionMenu === appt.id && (
                                <div className="absolute right-0 top-10 z-50 w-48 bg-white border border-gray-100 rounded-2xl shadow-2xl shadow-gray-200/60 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                                    <button
                                        onClick={() => { statusMutation.mutate({ id: appt.id, status: 'IN_PROGRESS' }); setOpenActionMenu(null) }}
                                        className="w-full text-left px-4 py-3 text-[12px] font-bold text-gray-600 hover:bg-purple-50 hover:text-purple-600 flex items-center gap-3 transition-colors"
                                    >
                                        <UserCheck size={14} /> Mark In Progress
                                    </button>
                                    <button
                                        onClick={() => { statusMutation.mutate({ id: appt.id, status: 'COMPLETED' }); setOpenActionMenu(null) }}
                                        className="w-full text-left px-4 py-3 text-[12px] font-bold text-gray-600 hover:bg-green-50 hover:text-green-600 flex items-center gap-3 transition-colors"
                                    >
                                        <Check size={14} /> Mark Completed
                                    </button>
                                    <div className="border-t border-gray-50" />
                                    <button
                                        onClick={() => { if (confirm('Delete this appointment?')) deleteMutation.mutate(appt.id); setOpenActionMenu(null) }}
                                        className="w-full text-left px-4 py-3 text-[12px] font-bold text-red-500 hover:bg-red-50 flex items-center gap-3 transition-colors"
                                    >
                                        <Trash2 size={14} /> Delete
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        )
    }

    // ── Daily View ─────────────────────────────────────────────────────────────
    const renderDayView = () => {
        const dayAppts = appointments.filter((a: any) => isSameDay(new Date(a.start_time), currentDate))

        return (
            <Card className="border-0 shadow-sm rounded-[32px] bg-white mt-8 overflow-hidden">
                <CardHeader className="px-8 py-7 border-b border-gray-50 flex flex-row items-center justify-between">
                    <CardTitle className="text-xl font-black text-[#0A1D37]">Daily Schedule</CardTitle>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{dayAppts.length} Appointment{dayAppts.length !== 1 ? 's' : ''}</span>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left min-w-[900px]">
                            <thead className="bg-[#FAFBFC] text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">
                                <tr>
                                    <th className="px-8 py-5">TIME</th>
                                    <th className="px-8 py-5">PATIENT</th>
                                    <th className="px-8 py-5">PHONE</th>
                                    <th className="px-8 py-5">REASON</th>
                                    <th className="px-8 py-5">PRACTITIONER</th>
                                    <th className="px-8 py-5">STATUS</th>
                                    <th className="px-8 py-5">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {dayAppts.map((appt: any) => {
                                    const eff = effectiveStatus(appt)
                                    return (
                                        <tr key={appt.id} className="hover:bg-gray-50/40 transition-all">
                                            <td className="px-8 py-5 font-black text-[#0A1D37] whitespace-nowrap">
                                                {format(new Date(appt.start_time), 'HH:mm')}
                                                <span className="text-gray-300 font-bold"> – {format(new Date(appt.end_time || appt.start_time), 'HH:mm')}</span>
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-full bg-[#E0F2FE] flex items-center justify-center text-[#00A8E8] font-black text-xs shrink-0">
                                                        {(appt.patient_name || '?')[0].toUpperCase()}
                                                    </div>
                                                    <div className="flex flex-col leading-tight">
                                                        <span className="font-black text-[#00A8E8] capitalize text-[13px]">{appt.patient_name}</span>
                                                        <span className="text-[10px] font-bold text-gray-400">P-{String(appt.patient).padStart(5, '0')}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 font-bold text-gray-400 text-[13px]">{appt.patient_phone || '—'}</td>
                                            <td className="px-8 py-5 font-bold text-gray-500 text-[13px]">{appt.reason || '—'}</td>
                                            <td className="px-8 py-5 font-bold text-gray-500 text-[13px]">{appt.dentist_name || 'Dr. Dentist'}</td>
                                            <td className="px-8 py-5">
                                                <span className={cn(
                                                    "px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border whitespace-nowrap",
                                                    STATUS_STYLES[eff] || STATUS_STYLES.SCHEDULED
                                                )}>
                                                    {STATUS_LABELS[eff] || eff}
                                                </span>
                                            </td>
                                            <td className="px-8 py-5">
                                                <ActionButtons appt={appt} />
                                            </td>
                                        </tr>
                                    )
                                })}
                                {dayAppts.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="py-20 text-center font-bold text-gray-300 italic uppercase tracking-widest text-xs">
                                            No clinical sessions booked for this day
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        )
    }

    // ── Weekly View ────────────────────────────────────────────────────────────
    const renderWeekView = () => {
        const start = startOfWeek(currentDate, { weekStartsOn: 1 })
        const weekDays = Array.from({ length: 7 }, (_, i) => addDays(start, i))

        return (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3 mt-8">
                {weekDays.map((day) => {
                    const dayAppts = appointments.filter((a: any) => isSameDay(new Date(a.start_time), day))
                    const isToday = isSameDay(day, new Date())
                    return (
                        <Card key={day.toString()} className={cn(
                            "border-0 shadow-sm rounded-[28px] overflow-hidden flex flex-col",
                            isToday ? "bg-[#EFF9FF] ring-2 ring-[#00A8E8]/20" : "bg-white"
                        )}>
                            <CardHeader className="p-5 border-b border-gray-50 pb-4">
                                <div className="text-center space-y-1">
                                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{format(day, 'EEE')}</p>
                                    <p className={cn(
                                        "text-xl font-black rounded-xl w-10 h-10 flex items-center justify-center mx-auto",
                                        isToday ? "bg-[#00A8E8] text-white shadow-lg shadow-blue-200" : "text-[#0A1D37]"
                                    )}>{format(day, 'd')}</p>
                                </div>
                            </CardHeader>
                            <CardContent className="p-3 space-y-2 flex-1">
                                {dayAppts.length === 0 ? (
                                    <p className="text-center text-gray-200 text-[10px] font-black py-6">—</p>
                                ) : (
                                    dayAppts.map((appt: any) => {
                                        const eff = effectiveStatus(appt)
                                        const isWaiting = eff === 'ARRIVED'
                                        return (
                                            <div
                                                key={appt.id}
                                                onClick={() => openEdit(appt)}
                                                className={cn(
                                                    "p-2.5 rounded-xl border cursor-pointer hover:shadow-md transition-all",
                                                    isWaiting ? "bg-amber-50 border-amber-200" : "bg-white border-gray-100 hover:border-[#00A8E8]/40"
                                                )}
                                            >
                                                <p className="text-[10px] font-black text-[#0A1D37]">{format(new Date(appt.start_time), 'HH:mm')}</p>
                                                <p className="text-[10px] font-bold text-[#00A8E8] truncate capitalize mt-0.5">{appt.patient_name}</p>
                                            </div>
                                        )
                                    })
                                )}
                            </CardContent>
                            {/* View button → drill to daily view */}
                            <div className="px-3 pb-4">
                                <button
                                    onClick={() => drillToDay(day)}
                                    className="w-full text-[10px] font-black text-[#00A8E8] uppercase tracking-widest hover:bg-blue-50 py-2 rounded-xl transition-colors"
                                >
                                    View
                                </button>
                            </div>
                        </Card>
                    )
                })}
            </div>
        )
    }

    // ── Monthly View ───────────────────────────────────────────────────────────
    const renderMonthView = () => {
        const monthStart = startOfMonth(currentDate)
        const calStart = startOfWeek(monthStart, { weekStartsOn: 1 })
        const calEnd = (() => {
            const me = endOfMonth(currentDate)
            const end = startOfWeek(me, { weekStartsOn: 1 })
            return addDays(end, 6)
        })()
        const days = eachDayOfInterval({ start: calStart, end: calEnd })

        return (
            <Card className="border-0 shadow-xl shadow-gray-200/40 rounded-[32px] bg-white mt-8 overflow-hidden">
                <div className="grid grid-cols-7 border-b border-gray-50 bg-[#FAFBFC]">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                        <div key={d} className="py-4 text-center text-[10px] font-black text-gray-400 uppercase tracking-widest">{d}</div>
                    ))}
                </div>
                <div className="grid grid-cols-7">
                    {days.map((day, i) => {
                        const dayAppts = appointments.filter((a: any) => isSameDay(new Date(a.start_time), day))
                        const isToday = isSameDay(day, new Date())
                        const inMonth = isSameMonth(day, currentDate)
                        return (
                            <div
                                key={i}
                                onClick={() => drillToDay(day)}
                                className={cn(
                                    "min-h-[130px] p-3 border-r border-b border-gray-50 transition-all cursor-pointer hover:bg-blue-50/20 group",
                                    !inMonth && "opacity-30 bg-gray-50/30",
                                    isToday && "bg-blue-50/10"
                                )}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <span className={cn(
                                        "text-sm font-black w-7 h-7 flex items-center justify-center rounded-lg",
                                        isToday ? "bg-[#00A8E8] text-white shadow-lg" : "text-[#0A1D37] group-hover:text-[#00A8E8]"
                                    )}>{format(day, 'd')}</span>
                                    {dayAppts.length > 0 && (
                                        <span className="text-[9px] font-black text-[#00A8E8] bg-blue-50 px-1.5 py-0.5 rounded-full">{dayAppts.length}</span>
                                    )}
                                </div>
                                <div className="space-y-1">
                                    {dayAppts.slice(0, 3).map((appt: any) => {
                                        const eff = effectiveStatus(appt)
                                        return (
                                            <div
                                                key={appt.id}
                                                onClick={e => { e.stopPropagation(); openEdit(appt) }}
                                                className={cn(
                                                    "text-[9px] font-bold p-1.5 rounded-lg truncate cursor-pointer border transition-all",
                                                    eff === 'ARRIVED' ? "bg-amber-50 border-amber-200 text-amber-700"
                                                        : eff === 'CONFIRMED' ? "bg-blue-50 border-blue-100 text-[#00A8E8]"
                                                            : eff === 'NO_SHOW' ? "bg-rose-50 border-rose-200 text-rose-600"
                                                                : "bg-white border-gray-100 text-gray-500 hover:border-[#00A8E8]"
                                                )}
                                            >
                                                {format(new Date(appt.start_time), 'HH:mm')} {appt.patient_name}
                                            </div>
                                        )
                                    })}
                                    {dayAppts.length > 3 && (
                                        <p className="text-[8px] font-black text-center text-gray-300">+{dayAppts.length - 3} more</p>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </Card>
        )
    }

    // ── List View ─────────────────────────────────────────────────────────────
    const renderListView = () => {
        const filtered = appointments.filter((a: any) =>
            a.patient_name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
            a.reason?.toLowerCase().includes(patientSearch.toLowerCase()) ||
            a.dentist_name?.toLowerCase().includes(patientSearch.toLowerCase())
        )

        return (
            <Card className="border-0 shadow-sm rounded-[32px] bg-white mt-8 overflow-hidden">
                <CardHeader className="px-8 py-7 border-b border-gray-50 flex flex-row items-center justify-between">
                    <CardTitle className="text-xl font-black text-[#0A1D37]">Clinical Appointment Ledger</CardTitle>
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
                            <Input
                                placeholder="Search appointments..."
                                value={patientSearch}
                                onChange={e => setPatientSearch(e.target.value)}
                                className="h-10 pl-10 pr-4 w-64 rounded-xl bg-gray-50 border-0 font-bold text-xs"
                            />
                        </div>
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{filtered.length} Record{filtered.length !== 1 ? 's' : ''}</span>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left min-w-[1000px]">
                            <thead className="bg-[#FAFBFC] text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">
                                <tr>
                                    <th className="px-8 py-5">DATE & TIME</th>
                                    <th className="px-8 py-5">PATIENT</th>
                                    <th className="px-8 py-5">PHONE</th>
                                    <th className="px-8 py-5">REASON / CLINICAL NOTE</th>
                                    <th className="px-8 py-5">PRACTITIONER</th>
                                    <th className="px-8 py-5">STATUS</th>
                                    <th className="px-8 py-5">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {filtered.map((appt: any) => {
                                    const eff = effectiveStatus(appt)
                                    return (
                                        <tr key={appt.id} className="hover:bg-gray-50/40 transition-all">
                                            <td className="px-8 py-5 whitespace-nowrap">
                                                <div className="flex flex-col">
                                                    <span className="font-black text-[#0A1D37]">{format(new Date(appt.start_time), 'dd MMM yyyy')}</span>
                                                    <span className="text-[11px] font-bold text-gray-300">{format(new Date(appt.start_time), 'HH:mm')} – {format(new Date(appt.end_time || appt.start_time), 'HH:mm')}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-full bg-[#E0F2FE] flex items-center justify-center text-[#00A8E8] font-black text-xs shrink-0">
                                                        {(appt.patient_name || '?')[0].toUpperCase()}
                                                    </div>
                                                    <div className="flex flex-col leading-tight">
                                                        <span className="font-black text-[#00A8E8] capitalize text-[13px]">{appt.patient_name}</span>
                                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">ID: {appt.patient}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 font-bold text-gray-400 text-[13px]">{appt.patient_phone || '—'}</td>
                                            <td className="px-8 py-5">
                                                <div className="flex flex-col gap-1">
                                                    <span className="font-black text-gray-600 text-[13px]">{appt.reason || 'Routine Checkup'}</span>
                                                    {appt.notes && <span className="text-[10px] text-gray-300 font-medium truncate max-w-[200px]">{appt.notes}</span>}
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-2">
                                                    <User size={12} className="text-gray-300" />
                                                    <span className="font-bold text-gray-500 text-[13px]">{appt.dentist_name || 'Dr. Dentist'}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <span className={cn(
                                                    "px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border whitespace-nowrap",
                                                    STATUS_STYLES[eff] || STATUS_STYLES.SCHEDULED
                                                )}>
                                                    {STATUS_LABELS[eff] || eff}
                                                </span>
                                            </td>
                                            <td className="px-8 py-5">
                                                <ActionButtons appt={appt} />
                                            </td>
                                        </tr>
                                    )
                                })}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="py-24 text-center">
                                            <div className="flex flex-col items-center gap-3 opacity-20">
                                                <CalendarIcon size={48} className="text-gray-400" />
                                                <p className="font-black text-xs uppercase tracking-[0.2em] text-gray-400">No appointments found in ledger</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        )
    }

    // ── Render ─────────────────────────────────────────────────────────────────

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-20">

            {/* New / Edit Appointment Dialog */}
            <Dialog open={isNewApptOpen || isEditApptOpen} onOpenChange={(open) => {
                if (!open) { setIsNewApptOpen(false); setIsEditApptOpen(false); setActiveAppt(null); setSelectedPatient(null) }
            }}>
                <DialogContent className="max-w-2xl w-[95vw] sm:w-full rounded-[40px] p-0 border-0 shadow-2xl overflow-hidden bg-white max-h-[90vh] flex flex-col">
                    <DialogHeader className="px-10 py-8 border-b border-gray-50 shrink-0">
                        <DialogTitle className="text-2xl font-black text-[#0A1D37] leading-none">
                            {isEditApptOpen ? 'Update' : 'Schedule'} Appointment
                        </DialogTitle>
                        <DialogDescription className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Clinical Intake Form</DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto scrollbar-hide">
                        <div className="px-10 py-8 space-y-10">
                            {/* Patient Selection */}
                            <div className="space-y-4">
                                <Label className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Patient Search</Label>
                                {selectedPatient ? (
                                    <div className="h-20 px-8 flex items-center justify-between border-2 border-[#00A8E8]/20 rounded-[30px] bg-[#f0f9ff]/30">
                                        <div className="flex items-center gap-6">
                                            <div className="w-12 h-12 rounded-2xl bg-[#00A8E8] flex items-center justify-center text-white font-black text-xs shadow-lg">
                                                {selectedPatient.first_name[0]}{selectedPatient.last_name ? selectedPatient.last_name[0] : ''}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="font-black text-[#0A1D37] text-lg leading-tight uppercase">{selectedPatient.first_name} {selectedPatient.last_name}</span>
                                                <span className="text-[11px] font-bold text-gray-400 tracking-widest">P-{selectedPatient.id} • {selectedPatient.phone_number}</span>
                                            </div>
                                        </div>
                                        {!isEditApptOpen && (
                                            <Button variant="ghost" size="icon" onClick={() => { setSelectedPatient(null); setShowCreatePatient(false) }} className="text-red-400 hover:text-red-500 hover:bg-red-50 rounded-full h-10 w-10"><X size={20} /></Button>
                                        )}
                                    </div>
                                ) : showCreatePatient ? (
                                    /* ── Inline Create Patient Form ── */
                                    <div className="border-2 border-dashed border-[#00A8E8]/30 rounded-[28px] p-6 bg-blue-50/20 space-y-5">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="w-7 h-7 rounded-lg bg-[#00A8E8] flex items-center justify-center">
                                                    <Plus size={14} className="text-white" />
                                                </div>
                                                <p className="text-[11px] font-black text-[#0A1D37] uppercase tracking-widest">New Patient Registration</p>
                                            </div>
                                            <button onClick={() => { setShowCreatePatient(false); setNewPatientForm({ first_name: '', last_name: '', phone_number: '', gender: '', date_of_birth: '' }) }} className="text-gray-300 hover:text-gray-500 transition-colors">
                                                <X size={16} />
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="space-y-1.5">
                                                <Label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">First Name *</Label>
                                                <Input
                                                    value={newPatientForm.first_name}
                                                    onChange={e => setNewPatientForm({ ...newPatientForm, first_name: e.target.value })}
                                                    placeholder="e.g. Jane"
                                                    className="h-11 px-4 rounded-xl border-gray-100 font-bold text-[#0A1D37] bg-white"
                                                />
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Last Name *</Label>
                                                <Input
                                                    value={newPatientForm.last_name}
                                                    onChange={e => setNewPatientForm({ ...newPatientForm, last_name: e.target.value })}
                                                    placeholder="e.g. Doe"
                                                    className="h-11 px-4 rounded-xl border-gray-100 font-bold text-[#0A1D37] bg-white"
                                                />
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Phone *</Label>
                                                <Input
                                                    value={newPatientForm.phone_number}
                                                    onChange={e => setNewPatientForm({ ...newPatientForm, phone_number: e.target.value })}
                                                    placeholder="07XX XXX XXX"
                                                    className="h-11 px-4 rounded-xl border-gray-100 font-bold text-[#0A1D37] bg-white"
                                                />
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Gender *</Label>
                                                <select
                                                    value={newPatientForm.gender}
                                                    onChange={e => setNewPatientForm({ ...newPatientForm, gender: e.target.value })}
                                                    className="w-full h-11 px-4 rounded-xl border border-gray-100 font-bold text-[#0A1D37] bg-white outline-none text-sm"
                                                >
                                                    <option value="">-- Select --</option>
                                                    <option>Male</option>
                                                    <option>Female</option>
                                                    <option>Other</option>
                                                </select>
                                            </div>
                                            <div className="col-span-2 space-y-1.5">
                                                <Label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Date of Birth *</Label>
                                                <Input
                                                    type="date"
                                                    value={newPatientForm.date_of_birth}
                                                    onChange={e => setNewPatientForm({ ...newPatientForm, date_of_birth: e.target.value })}
                                                    className="h-11 px-4 rounded-xl border-gray-100 font-bold text-[#0A1D37] bg-white"
                                                />
                                            </div>
                                        </div>
                                        <Button
                                            onClick={() => {
                                                const { first_name, last_name, phone_number, gender, date_of_birth } = newPatientForm
                                                if (!first_name || !last_name || !phone_number || !gender || !date_of_birth) {
                                                    alert('Please fill in all required fields.')
                                                    return
                                                }
                                                createPatientMutation.mutate(newPatientForm)
                                            }}
                                            disabled={createPatientMutation.isPending}
                                            className="w-full h-11 rounded-xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[11px] uppercase tracking-widest shadow-lg shadow-blue-100 flex items-center justify-center gap-2"
                                        >
                                            {createPatientMutation.isPending ? (
                                                <><span className="animate-spin border-2 border-white/30 border-t-white rounded-full w-4 h-4" /> Creating...</>
                                            ) : (
                                                <><Plus size={14} /> Create & Select Patient</>
                                            )}
                                        </Button>
                                    </div>
                                ) : (
                                    /* ── Search Input + Dropdown ── */
                                    <div className="relative">
                                        <div className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300"><Search size={20} /></div>
                                        <Input
                                            placeholder="Type patient name or ID..."
                                            value={patientSearch}
                                            onChange={e => setPatientSearch(e.target.value)}
                                            className="h-16 pl-16 pr-8 bg-gray-50/50 border-gray-100 rounded-[28px] font-bold text-[#0A1D37] placeholder:text-gray-300 focus:ring-2 focus:ring-[#00A8E8]/20"
                                        />
                                        {/* Results dropdown */}
                                        {patientSearch.length >= 2 && (
                                            <div className="absolute z-[100] w-full mt-3 bg-white border border-gray-100 rounded-[32px] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2">
                                                {searchResults.length > 0 ? (
                                                    <div className="p-3 max-h-56 overflow-y-auto">
                                                        {searchResults.map((p: any) => (
                                                            <button key={p.id} onClick={() => setSelectedPatient(p)} className="w-full text-left p-4 hover:bg-blue-50 rounded-2xl group transition-all">
                                                                <div className="flex items-center gap-4">
                                                                    <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center group-hover:bg-[#00A8E8] group-hover:text-white transition-all"><User size={18} /></div>
                                                                    <div>
                                                                        <p className="font-black text-[#0A1D37] leading-none uppercase">{p.first_name} {p.last_name}</p>
                                                                        <p className="text-[10px] font-bold text-gray-400 mt-1">📞 {p.phone_number} &nbsp;•&nbsp; ID: {p.id_number || 'N/A'}</p>
                                                                    </div>
                                                                </div>
                                                            </button>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    /* No results — offer to create */
                                                    <div className="p-5 flex flex-col items-center gap-3 text-center">
                                                        <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center">
                                                            <User size={20} className="text-gray-300" />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-black text-gray-500">No patient found for <span className="text-[#0A1D37]">"{patientSearch}"</span></p>
                                                            <p className="text-[10px] font-bold text-gray-300 mt-0.5">Would you like to register a new patient?</p>
                                                        </div>
                                                        <button
                                                            onClick={() => { setShowCreatePatient(true); setPatientSearch('') }}
                                                            className="flex items-center gap-2 bg-[#00A8E8] hover:bg-[#0096D1] text-white text-[11px] font-black uppercase tracking-widest px-5 py-2.5 rounded-xl shadow-md shadow-blue-100 transition-all"
                                                        >
                                                            <Plus size={13} /> Create New Patient
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <Label className="ml-4 text-[11px] font-black text-gray-400 uppercase tracking-widest">Date</Label>
                                    <div className="relative">
                                        <CalendarIcon className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                        <Input type="text" value={format(currentDate, 'EEEE, d MMM yyyy')} readOnly className="h-16 pl-14 bg-gray-50/50 border-gray-100 rounded-[28px] font-black text-[#0A1D37]" />
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <Label className="ml-4 text-[11px] font-black text-gray-400 uppercase tracking-widest">Starting Time</Label>
                                    <div className="relative">
                                        <Clock className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                        <Input type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} className="h-16 pl-14 border-gray-100 rounded-[28px] font-black text-[#0A1D37] focus:ring-2 focus:ring-[#00A8E8]/20" />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <Label className="ml-4 text-[11px] font-black text-gray-400 uppercase tracking-widest">Duration</Label>
                                    <select value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} className="w-full h-16 px-8 border border-gray-100 rounded-[28px] font-black text-[#0A1D37] appearance-none bg-gray-50/50 outline-none">
                                        <option value="15">15 Minutes</option>
                                        <option value="30">30 Minutes</option>
                                        <option value="45">45 Minutes</option>
                                        <option value="60">1 Hour</option>
                                        <option value="90">1.5 Hours</option>
                                        <option value="120">2 Hours</option>
                                    </select>
                                </div>
                                <div className="space-y-3">
                                    <Label className="ml-4 text-[11px] font-black text-gray-400 uppercase tracking-widest">Clinical Status</Label>
                                    <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="w-full h-16 px-8 border border-gray-100 rounded-[28px] font-black text-[#0A1D37] appearance-none bg-gray-50/50 outline-none">
                                        <option value="SCHEDULED">Scheduled</option>
                                        <option value="CONFIRMED">Confirmed</option>
                                        <option value="ARRIVED">Waiting (In Room)</option>
                                        <option value="IN_PROGRESS">Surgery In Progress</option>
                                        <option value="COMPLETED">Completed</option>
                                        <option value="CANCELLED">Cancelled</option>
                                        <option value="NO_SHOW">No Show</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <Label className="ml-4 text-[11px] font-black text-gray-400 uppercase tracking-widest">Nature of Visit</Label>
                                <Input placeholder="e.g. Tooth Extraction, Scaling, Root Canal..." value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} className="h-16 px-8 border-gray-100 rounded-[28px] font-bold text-[#0A1D37] placeholder:text-gray-300" />
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="px-10 py-8 bg-gray-50/30 border-t border-gray-50 flex items-center shrink-0">
                        {isEditApptOpen && (
                            <Button variant="ghost" onClick={() => deleteMutation.mutate(activeAppt.id)} className="h-14 px-6 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-2xl font-black flex items-center gap-2">
                                <Trash2 size={18} /> Cancel Appointment
                            </Button>
                        )}
                        <div className="flex gap-4 ml-auto">
                            <Button variant="ghost" onClick={() => { setIsNewApptOpen(false); setIsEditApptOpen(false) }} className="h-14 px-8 rounded-2xl bg-white border border-gray-200 font-bold text-gray-500">Close</Button>
                            <Button onClick={() => mutation.mutate(form)} className="h-14 px-12 rounded-[24px] bg-[#00A8E8] text-white font-black hover:bg-[#0096D1] shadow-2xl shadow-[#00A8E8]/30 border-b-4 border-b-[#003B73]/20">
                                {mutation.isPending ? 'Processing...' : (isEditApptOpen ? 'Apply Changes' : 'Confirm Booking')}
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Send SMS / WhatsApp Dialog */}
            <Dialog open={isSmsOpen} onOpenChange={setIsSmsOpen}>
                <DialogContent className="max-w-2xl w-[95vw] sm:w-full rounded-[40px] p-0 border-0 shadow-2xl overflow-hidden bg-white max-h-[90vh] flex flex-col">
                    <DialogHeader className="px-10 py-8 border-b border-gray-50 shrink-0">
                        <DialogTitle className="text-2xl font-black text-[#0A1D37]">Send Communication</DialogTitle>
                        <DialogDescription className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Direct Patient Messaging</DialogDescription>
                    </DialogHeader>
                    <div className="flex-1 overflow-y-auto scrollbar-hide">
                        <div className="px-10 py-8 space-y-8">
                            <div className="bg-[#FAFBFC] p-8 rounded-[40px] flex items-center gap-8 border border-gray-50">
                                <div className="w-20 h-20 bg-[#00A8E8] text-white font-black text-2xl flex items-center justify-center rounded-[28px] shadow-xl shadow-[#00A8E8]/20">
                                    {activeAppt?.patient_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-2xl font-black text-[#0A1D37] leading-none uppercase tracking-tighter">{activeAppt?.patient_name}</h3>
                                    <p className="text-sm font-bold text-[#00A8E8] tracking-widest">{activeAppt?.patient_phone || '254XXXXXXXXX'}</p>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-2">Clinical Templates</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <Button variant="outline" onClick={() => setTemplate('reminder')} className="h-16 rounded-[24px] border-gray-100 font-bold px-6 justify-start gap-4 hover:border-[#00A8E8] hover:bg-blue-50"><CalendarIcon size={18} className="text-[#00A8E8]" /> Appointment Reminder</Button>
                                    <Button variant="outline" onClick={() => setTemplate('confirmation')} className="h-16 rounded-[24px] border-gray-100 font-bold px-6 justify-start gap-4 hover:border-[#00A8E8] hover:bg-blue-50"><CheckCircle2 size={18} className="text-[#00A8E8]" /> Slot Confirmation</Button>
                                    <Button variant="outline" onClick={() => setTemplate('thank')} className="h-16 rounded-[24px] border-gray-100 font-bold px-6 justify-start gap-4 hover:border-[#00A8E8] hover:bg-blue-50"><Heart size={18} className="text-red-400" /> Post-Op Follow up</Button>
                                    <Button onClick={() => setSmsMessage('')} className="h-16 rounded-[24px] bg-[#22C55E] hover:bg-[#16A34A] text-white font-black px-6 justify-start gap-4 shadow-xl shadow-green-100"><MessageSquare size={18} /> Custom Direct Message</Button>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-2">Message Body</p>
                                <div className="relative">
                                    <textarea
                                        className="w-full h-44 p-8 bg-gray-50/50 border border-gray-100 rounded-[40px] text-lg font-bold text-[#0A1D37] outline-none focus:ring-2 focus:ring-[#00A8E8]/20 resize-none placeholder:text-gray-200"
                                        placeholder="Enter your message here..."
                                        value={smsMessage}
                                        onChange={e => setSmsMessage(e.target.value.slice(0, 160))}
                                    />
                                    <div className="absolute bottom-8 right-8 text-[11px] font-black text-gray-300">{smsMessage.length} / 160</div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="px-10 py-8 bg-gray-50 border-t border-gray-50 grid grid-cols-2 gap-4 shrink-0">
                        <Button variant="ghost" onClick={() => setIsSmsOpen(false)} className="h-16 rounded-[24px] bg-white border border-gray-100 font-black text-gray-400">Cancel</Button>
                        <Button onClick={handleSmsSend} className="h-16 rounded-[24px] bg-[#00A8E8] text-white font-black hover:bg-[#0096D1] shadow-2xl shadow-[#00A8E8]/30 flex items-center justify-center gap-4">
                            <MessageCircle size={24} /> Send WhatsApp
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Header Controls */}
            <div className="flex flex-col xl:flex-row justify-between items-start gap-10">
                <div className="space-y-6 flex-1 w-full">
                    <div className="flex items-center gap-6">
                        <div className="flex gap-2">
                            <Button variant="ghost" size="icon" onClick={() => setCurrentDate(view === 'Month' ? subMonths(currentDate, 1) : view === 'Week' ? subWeeks(currentDate, 1) : subDays(currentDate, 1))} className="h-12 w-12 text-[#00A8E8] bg-white border border-gray-100 shadow-sm rounded-2xl hover:bg-blue-50"><ChevronLeft size={24} /></Button>
                            <Button variant="ghost" size="icon" onClick={() => setCurrentDate(view === 'Month' ? addMonths(currentDate, 1) : view === 'Week' ? addWeeks(currentDate, 1) : addDays(currentDate, 1))} className="h-12 w-12 text-[#00A8E8] bg-white border border-gray-100 shadow-sm rounded-2xl hover:bg-blue-50"><ChevronRight size={24} /></Button>
                        </div>
                        <h2 className="text-3xl font-black text-[#0A1D37] tracking-tight whitespace-nowrap">
                            {view === 'Month' ? format(currentDate, 'MMMM yyyy') : view === 'Week' ? `Week of ${format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'do MMM')}` : format(currentDate, 'EEEE d MMM')}
                        </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex bg-white p-1.5 rounded-[24px] border border-gray-100 shadow-xl shadow-gray-200/40">
                            {['Day', 'Week', 'Month', 'List'].map(v => (
                                <button key={v} onClick={() => setView(v)} className={cn("px-8 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all", view === v ? "bg-[#00A8E8] text-white shadow-xl shadow-[#00A8E8]/20" : "text-gray-400 hover:text-[#0A1D37]")}>{v}</button>
                            ))}
                        </div>
                        <Button variant="outline" onClick={() => { setCurrentDate(new Date()); setView('Day') }} className="h-14 border-gray-100 rounded-[24px] px-8 bg-white text-[11px] font-black uppercase tracking-widest text-[#0A1D37] shadow-lg shadow-gray-200/20 active:scale-95">Today</Button>
                        <div className="relative group cursor-pointer" onClick={() => dateInputRef.current?.showPicker()}>
                            <div className="h-14 pl-6 pr-14 bg-white border-2 border-gray-50 rounded-[24px] text-[13px] font-black text-[#0A1D37] shadow-lg shadow-gray-200/20 flex items-center gap-4 hover:border-[#00A8E8]/20 transition-all">
                                <CalendarIcon className="text-[#00A8E8]" size={18} />
                                <span>Specific Date</span>
                            </div>
                            <input type="date" ref={dateInputRef} className="absolute inset-0 opacity-0 cursor-pointer pointer-events-none" onChange={e => { setCurrentDate(new Date(e.target.value)); setView('Day') }} />
                        </div>
                    </div>
                </div>
                <Button onClick={() => { setIsNewApptOpen(true); setActiveAppt(null); setSelectedPatient(null) }} className="w-full xl:w-auto bg-[#00A8E8] hover:bg-[#0096D1] text-white px-12 h-16 rounded-[28px] flex items-center justify-center gap-4 font-black text-base uppercase shadow-2xl shadow-[#00A8E8]/30 active:scale-95 border-b-4 border-b-[#003B73]/20">
                    <Plus size={24} /> New Appointment
                </Button>
            </div>

            {/* Calendar Views */}
            <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                {view === 'Day' && renderDayView()}
                {view === 'Week' && renderWeekView()}
                {view === 'Month' && renderMonthView()}
                {view === 'List' && renderListView()}
            </div>

            {isLoading && (
                <div className="fixed inset-0 bg-white/50 backdrop-blur-sm z-[100] flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <Loader2 className="w-12 h-12 text-[#00A8E8] animate-spin" />
                        <p className="text-xs font-black text-[#00A8E8] uppercase tracking-widest">Synchronizing Schedule...</p>
                    </div>
                </div>
            )}
        </div>
    )
}

const Loader2 = ({ className }: { className?: string }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
)

export default AppointmentsPage
