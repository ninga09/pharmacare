import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
    Plus,
    Search,
    Clock,
    Phone,
    UserCircle,
    Calendar,
    Check,
    X,
    Eye,
    Loader2,
    Briefcase,
    ChevronRight,
    UserPlus
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import api from '@/api/axios'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const WaitingRoomPage = () => {
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)

    const { data: entries, isLoading } = useQuery({
        queryKey: ['waiting-room', searchTerm, page],
        queryFn: async () => {
            const response = await api.get('appointments/waiting-room/', { params: { search: searchTerm, page } })
            return response.data
        }
    })

    const updateStatusMutation = useMutation({
        mutationFn: ({ id, status }: { id: number, status: string }) =>
            api.patch(`appointments/waiting-room/${id}/`, { status }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['waiting-room'] })
            toast.success('Status updated')
        }
    })

    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.delete(`appointments/waiting-room/${id}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['waiting-room'] })
            toast.success('Removed from queue')
        }
    })

    const results = entries?.results || (Array.isArray(entries) ? entries : [])

    // Calculate stats from results (real-time filtering for display)
    const stats = {
        waiting: results.filter((e: any) => e.status === 'WAITING').length || 0,
        called: results.filter((e: any) => e.status === 'CALLED').length || 0,
        inConsultation: results.filter((e: any) => e.status === 'IN_CONSULTATION').length || 0
    }

    return (
        <div className="p-8 space-y-8 animate-in fade-in duration-500 bg-[#F0F2F5] min-h-screen font-sans">
            {/* Header */}
            <div className="flex justify-between items-center px-2">
                <h1 className="text-3xl font-black text-[#0A1B39] tracking-tight">Waiting Room</h1>
                <Button
                    onClick={() => navigate('/patients/new')}
                    className="bg-[#00A8E8] hover:bg-[#0096D1] text-white px-6 h-12 rounded-xl flex items-center gap-3 shadow-lg shadow-blue-200 transition-all font-black text-[11px] uppercase tracking-widest"
                >
                    <UserPlus size={18} />
                    Add Patient
                </Button>
            </div>

            {/* Summary Analytics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Waiting', count: stats.waiting, icon: Clock, color: 'text-orange-500', bg: 'bg-orange-50' },
                    { label: 'Called', count: stats.called, icon: Phone, color: 'text-[#00A8E8]', bg: 'bg-[#F0F9FF]' },
                    { label: 'In Consultation', count: stats.inConsultation, icon: Briefcase, color: 'text-amber-600', bg: 'bg-amber-50' }
                ].map((s, idx) => (
                    <Card key={idx} className="border-0 shadow-sm rounded-[32px] overflow-hidden bg-white">
                        <CardContent className="p-8 flex items-center gap-8">
                            <div className={cn('w-16 h-16 rounded-[24px] flex items-center justify-center flex-shrink-0 shadow-sm', s.bg)}>
                                <s.icon className={cn('w-7 h-7', s.color)} />
                            </div>
                            <div>
                                <p className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5">{s.label}</p>
                                <p className="text-4xl font-black text-[#0A1B39]">{s.count}</p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Smart Command Search */}
            <div className="relative group/search max-w-[100%] mx-auto">
                <div className="absolute left-8 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within/search:text-[#00A8E8] transition-colors z-10">
                    <Search size={22} />
                </div>
                <Input
                    placeholder="Search patient to add to waiting room or book appointment..."
                    className="w-full h-18 pl-20 pr-32 bg-white border-0 rounded-[28px] text-[15px] font-bold text-[#0A1B39] placeholder:text-gray-300 shadow-md shadow-gray-200/50 focus:ring-0 transition-all border-2 border-transparent focus:border-blue-50"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                <div className="absolute right-8 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-[#F8FAFC] border border-gray-100 rounded-lg text-[10px] font-black text-gray-400 uppercase tracking-widest shadow-sm">
                    Ctrl+K
                </div>
            </div>

            {/* Waiting List Container */}
            <div className="space-y-4">
                <div className="flex items-center gap-3 px-4">
                    <h2 className="text-base font-black text-[#0A1B39] uppercase tracking-widest">Queue</h2>
                    <div className="h-px flex-1 bg-gray-100"></div>
                </div>

                <div className="space-y-4">
                    {isLoading ? (
                        <div className="py-20 text-center font-black text-gray-300 uppercase tracking-widest animate-pulse">Syncing waiting queue...</div>
                    ) : results?.filter((e: any) => e.status !== 'COMPLETED').length === 0 ? (
                        <div className="py-24 text-center bg-white rounded-[40px] border border-dashed border-gray-200">
                            <div className="text-gray-300 font-bold italic uppercase tracking-[.25em]">The waiting room is currently empty</div>
                        </div>
                    ) : (
                        results?.filter((e: any) => e.status !== 'COMPLETED').map((entry: any, index: number) => (
                            <Card
                                key={entry.id}
                                className="group border-0 shadow-sm rounded-[32px] overflow-hidden bg-white hover:bg-slate-50/50 transition-all duration-300 border-l-4 border-l-transparent hover:border-l-[#00A8E8]"
                            >
                                <CardContent className="p-6 flex items-center gap-6">
                                    {/* Numbering */}
                                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-[#00A8E8] font-black text-xs shadow-inner">
                                        {index + 1}
                                    </div>

                                    {/* Avatar */}
                                    <div className="w-14 h-14 rounded-full bg-[#F0F7FF] flex items-center justify-center text-[#00A8E8] font-black text-2xl border border-blue-100 shadow-sm uppercase">
                                        {entry.patient_name?.[0] || 'U'}
                                    </div>

                                    {/* Details */}
                                    <div className="flex-1 space-y-1">
                                        <div className="flex items-center gap-3">
                                            <h3 className="text-lg font-black text-[#0A1D37] leading-none">{entry.patient_name}</h3>
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 px-2 py-0.5 rounded">P-{String(entry.patient).padStart(5, '0')}</span>
                                        </div>
                                        <div className="flex items-center gap-5 pt-0.5">
                                            <div className="flex items-center gap-2 text-[11px] font-bold text-gray-400 leading-none">
                                                <div className="w-1 h-1 bg-blue-400 rounded-full"></div>
                                                Arrived at {new Date(entry.arrived_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                            <div className="flex items-center gap-2 text-[11px] font-bold text-gray-400 leading-none">
                                                <Phone size={11} className="text-gray-300" />
                                                {entry.patient_phone || "No phone recorded"}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Status Badge (Center) */}
                                    <div className="hidden lg:block">
                                        <span className={cn(
                                            "px-5 py-2 rounded-2xl text-[9px] font-black uppercase tracking-widest border shadow-sm",
                                            entry.status === 'WAITING' ? "bg-orange-50 text-orange-600 border-orange-100" :
                                                entry.status === 'CALLED' ? "bg-blue-50 text-[#00A8E8] border-blue-100" :
                                                    "bg-[#F0FDF4] text-emerald-600 border-emerald-100"
                                        )}>
                                            {entry.status === 'IN_CONSULTATION' ? 'In Consultation' :
                                                entry.status === 'CALLED' ? 'On Call' : 'Waiting'}
                                        </span>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-3">
                                        {entry.status === 'WAITING' ? (
                                            <Button
                                                onClick={() => updateStatusMutation.mutate({ id: entry.id, status: 'CALLED' })}
                                                className="h-10 px-6 rounded-xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest shadow-md shadow-blue-100 transition-all active:scale-95"
                                            >
                                                Call
                                            </Button>
                                        ) : entry.status === 'CALLED' ? (
                                            <Button
                                                onClick={() => updateStatusMutation.mutate({ id: entry.id, status: 'IN_CONSULTATION' })}
                                                className="h-10 px-6 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-black text-[10px] uppercase tracking-widest shadow-md shadow-orange-100 transition-all active:scale-95"
                                            >
                                                Start Consultation
                                            </Button>
                                        ) : (
                                            <Button
                                                onClick={() => navigate(`/patients/${entry.patient}`)}
                                                className="h-10 px-6 rounded-xl bg-white text-[#0A1D37] border border-gray-100 font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm"
                                            >
                                                View Record
                                            </Button>
                                        )}

                                        <div className="flex items-center gap-1">
                                            <Button
                                                variant="ghost" size="icon"
                                                onClick={() => navigate(`/appointments?patientId=${entry.patient}`)}
                                                className="h-10 w-10 rounded-xl text-gray-400 hover:text-[#0A1B39] hover:bg-slate-100 transition-all"
                                            >
                                                <Calendar size={18} />
                                            </Button>
                                            <Button
                                                variant="ghost" size="icon"
                                                onClick={() => {
                                                    let next = 'CALLED'
                                                    if (entry.status === 'CALLED') next = 'IN_CONSULTATION'
                                                    else if (entry.status === 'IN_CONSULTATION') next = 'COMPLETED'
                                                    updateStatusMutation.mutate({ id: entry.id, status: next })
                                                }}
                                                className="h-10 w-10 rounded-xl text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 transition-all"
                                            >
                                                <Check size={20} />
                                            </Button>
                                            <Button
                                                variant="ghost" size="icon"
                                                onClick={() => {
                                                    if (confirm("Remove patient from queue?")) deleteMutation.mutate(entry.id)
                                                }}
                                                className="h-10 w-10 rounded-xl text-gray-400 hover:text-rose-500 hover:bg-rose-50 transition-all"
                                            >
                                                <X size={18} />
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            </div>

            {/* Pagination / Footer */}
            {entries?.count > 0 && (
                <div className="flex items-center justify-between px-6 py-4 bg-white/50 backdrop-blur-sm rounded-[24px] border border-white">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                        Showing <span className="text-[#0A1B39]">{results?.length}</span> of <span className="text-[#0A1B39]">{entries?.count}</span> patients in queue
                    </p>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            disabled={!entries?.previous}
                            onClick={() => setPage(p => p - 1)}
                            className="h-9 rounded-lg px-4 text-[9px] font-black uppercase tracking-widest text-gray-400 border-gray-100"
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            disabled={!entries?.next}
                            onClick={() => setPage(p => p + 1)}
                            className="h-9 rounded-lg px-4 text-[9px] font-black uppercase tracking-widest text-[#00A8E8] border-blue-50"
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default WaitingRoomPage
