import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
    Users,
    Calendar,
    Clock,
    Banknote,
    Plus,
    ChevronRight,
    CalendarCheck
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import api from '@/api/axios'
import { cn } from '@/lib/utils'

const Dashboard = () => {
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { data: summary, isLoading } = useQuery({
        queryKey: ['dashboard-summary'],
        queryFn: async () => {
            const response = await api.get('core/summary/')
            return response.data
        },
        refetchInterval: 10000 // Real-time updates every 10 seconds
    })

    const updateWaitingStatus = useMutation({
        mutationFn: ({ id, status }: { id: number; status: string; patient_id?: number }) =>
            api.patch(`appointments/waiting-room/${id}/`, { status }),
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
            queryClient.invalidateQueries({ queryKey: ['waiting-room'] })

            if (variables.status === 'IN_CONSULTATION' && variables.patient_id) {
                navigate(`/patients/${variables.patient_id}`)
            }
        }
    })



    const stats = [
        { title: 'Patients', value: summary?.stats?.total_patients ?? '0', icon: Users, color: 'bg-[#e0f2fe]', iconColor: 'text-[#00A8E8]' },
        { title: 'Today Appointments', value: summary?.stats?.today_appointments ?? '0', icon: Calendar, color: 'bg-[#fff7ed]', iconColor: 'text-[#f59e0b]' },
        { title: 'Waiting', value: summary?.stats?.waiting_count ?? '0', icon: Clock, color: 'bg-[#fffaeb]', iconColor: 'text-[#d97706]' },
        { title: 'Monthly revenue', value: `${summary?.stats?.monthly_revenue ?? '0'} Ksh`, icon: Banknote, color: 'bg-[#f0f9ff]', iconColor: 'text-[#00A8E8]' },
    ]

    if (isLoading) return <div className="flex items-center justify-center h-full text-gray-400 font-medium">Loading Dashboard Data...</div>

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Header Area */}
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-extrabold text-[#0A1D37] tracking-tight">Dashboard</h1>
                <Button
                    onClick={() => navigate('/patients/new')}
                    className="bg-[#00A8E8] hover:bg-[#0096D1] text-white px-6 h-11 rounded-xl flex items-center gap-3 shadow-lg shadow-[#00A8E8]/20 transition-all active:scale-95"
                >
                    <Plus size={20} />
                    <span className="font-bold">New patient</span>
                </Button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, idx) => (
                    <Card key={idx} className="border-0 shadow-md shadow-gray-200/50 hover:shadow-xl hover:shadow-gray-300/30 transition-all duration-300 group">
                        <CardContent className="p-6 flex items-center gap-5">
                            <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 duration-300", stat.color)}>
                                <stat.icon className={cn("w-7 h-7", stat.iconColor)} strokeWidth={1.5} />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-gray-400 mb-1">{stat.title}</p>
                                <div className="text-2xl font-black text-[#0A1D37] tracking-tight">{stat.value}</div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Today's Appointments */}
                <Card className="border-0 shadow-lg shadow-gray-200/60 overflow-hidden">
                    <CardHeader className="flex flex-row items-center justify-between border-b border-gray-50 bg-white/50 px-8 py-5">
                        <CardTitle className="text-lg font-black text-[#0A1D37]">Today's appointments</CardTitle>
                        <Button
                            onClick={() => navigate('/appointments?view=Day')}
                            variant="outline" size="sm" className="text-[#00A8E8] border-[#00A8E8]/20 hover:bg-[#00A8E8]/5 font-bold h-8 rounded-lg"
                        >
                            view all
                        </Button>
                    </CardHeader>
                    <CardContent className="h-[300px] overflow-y-auto px-8 py-6 scrollbar-hide">
                        {summary?.today_appointments_list?.length > 0 ? (
                            <div className="space-y-4">
                                {summary.today_appointments_list.map((appt: any) => (
                                    <div
                                        key={appt.id}
                                        onClick={() => navigate(`/appointments?apptId=${appt.id}`)}
                                        className="flex items-center justify-between p-4 bg-gray-50/50 rounded-2xl group hover:bg-white hover:shadow-md transition-all duration-300 border border-transparent hover:border-gray-100 cursor-pointer"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-[#0A1D37] font-bold text-sm shadow-sm">
                                                {appt.patient?.[0] || 'U'}
                                            </div>
                                            <div>
                                                <p className="font-bold text-[#0A1D37]">{appt.patient}</p>
                                                <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                                    <Clock size={12} /> {appt.time} • Dental Checkup
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={cn(
                                                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider",
                                                appt.status === 'SCHEDULED' ? "bg-orange-100 text-orange-600" : "bg-green-100 text-green-600"
                                            )}>
                                                {appt.status}
                                            </span>
                                            <ChevronRight className="text-gray-300 group-hover:text-[#00A8E8] transition-colors" size={18} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-gray-300 space-y-2">
                                <CalendarCheck size={48} strokeWidth={1} />
                                <p className="font-bold text-lg">No appointments today</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Waiting Room Section */}
                <Card className="border-0 shadow-lg shadow-gray-200/60 overflow-hidden">
                    <CardHeader className="flex flex-row items-center justify-between border-b border-gray-50 bg-white/50 px-8 py-5">
                        <CardTitle className="text-lg font-black text-[#0A1D37]">Waiting room</CardTitle>
                        <Button
                            onClick={() => navigate('/waiting-room')}
                            variant="outline" size="sm" className="text-gray-400 border-gray-200 hover:text-gray-600 font-bold h-8 rounded-lg"
                        >
                            Manage
                        </Button>
                    </CardHeader>
                    <CardContent className="h-[300px] overflow-y-auto px-8 py-6">
                        <div className="space-y-4">
                            {summary?.waiting_list?.map((w: any, idx: number) => (
                                <div key={w.id} className="flex items-center justify-between p-5 border border-gray-100 rounded-3xl group hover:border-[#00A8E8]/30 hover:bg-[#f0f9ff]/50 transition-all duration-300">
                                    <div className="flex items-center gap-5">
                                        <div className="w-10 h-10 rounded-2xl bg-[#f0f9ff] flex items-center justify-center text-[#00A8E8] font-black text-sm">
                                            {idx + 1}
                                        </div>
                                        <div>
                                            <p className="font-bold text-[#0A1D37] leading-none mb-1">{w.name}</p>
                                            <p className="text-xs text-gray-400 font-medium tracking-tight">Arrived at {w.arrived_at}</p>
                                        </div>
                                    </div>
                                    <Button
                                        onClick={() => {
                                            const nextStatus = w.status === 'WAITING' ? 'CALLED' : 'IN_CONSULTATION'
                                            updateWaitingStatus.mutate({
                                                id: w.id,
                                                status: nextStatus,
                                                patient_id: w.patient_id
                                            })
                                        }}
                                        disabled={updateWaitingStatus.isPending || (w.status !== 'WAITING' && w.status !== 'CALLED')}
                                        className={cn(
                                            "font-bold h-10 px-6 rounded-2xl active:scale-95 transition-all shadow-md",
                                            w.status === 'WAITING' ? "bg-[#00A8E8] hover:bg-[#0096D1] text-white shadow-blue-100" : "bg-orange-500 hover:bg-orange-600 text-white shadow-orange-100"
                                        )}
                                    >
                                        {updateWaitingStatus.isPending ? '...' : w.status === 'WAITING' ? 'Call' : 'Start'}
                                    </Button>
                                </div>
                            ))}
                            {summary?.waiting_list?.length === 0 && (
                                <div className="h-full flex flex-col items-center justify-center text-gray-200 pt-10">
                                    <Users size={32} />
                                    <p className="mt-2 font-medium">No one waiting</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Patients Table */}
            <Card className="border-0 shadow-lg shadow-gray-200/60 overflow-hidden mb-12">
                <CardHeader className="flex flex-row items-center justify-between border-b border-gray-50 bg-white/50 px-8 py-6">
                    <CardTitle className="text-lg font-black text-[#0A1D37]">Recent patients</CardTitle>
                    <Button variant="outline" size="sm" className="text-gray-400 border-gray-200 hover:text-gray-600 font-bold h-8 rounded-lg px-4">View all</Button>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-[#f8f9fa] text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">
                                <tr>
                                    <th className="px-8 py-5">No.</th>
                                    <th className="px-8 py-5">Name</th>
                                    <th className="px-8 py-5">Phone</th>
                                    <th className="px-8 py-5">City</th>
                                    <th className="px-8 py-5">Created on</th>
                                    <th className="px-8 py-5 text-right"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {summary?.recent_patients?.map((p: any) => (
                                    <tr key={p.id} className="group hover:bg-[#f0f9ff]/20 transition-colors">
                                        <td className="px-8 py-5 font-bold text-gray-400">{p.no}</td>
                                        <td className="px-8 py-5 font-black text-[#0A1D37]">{p.name}</td>
                                        <td className="px-8 py-5 text-gray-500 font-medium">{p.phone}</td>
                                        <td className="px-8 py-5 text-gray-400 font-medium">{p.city}</td>
                                        <td className="px-8 py-5 text-gray-500 font-medium">{p.created_on}</td>
                                        <td className="px-8 py-5 text-right">
                                            <Button
                                                onClick={() => navigate(`/patients/${p.id}`)}
                                                variant="outline" size="sm" className="text-gray-400 border-gray-200 group-hover:border-[#00A8E8]/20 group-hover:text-[#00A8E8] font-bold h-8 rounded-lg px-4"
                                            >
                                                View
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

export default Dashboard
