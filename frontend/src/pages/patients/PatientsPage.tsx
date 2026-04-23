import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
    Plus,
    Search,
    Edit,
    Trash,
    Eye,
    Archive,
    ChevronLeft,
    ChevronRight,
    Users
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import api from '@/api/axios'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import PermissionGuard from '@/components/auth/PermissionGuard'
import EditPatientDialog from './EditPatientDialog'

const PatientsPage = () => {
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState("20")
    const [isEditOpen, setIsEditOpen] = useState(false)
    const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null)

    const { data: patients, isLoading } = useQuery({
        queryKey: ['patients', searchTerm, page, pageSize],
        queryFn: async () => {
            const response = await api.get('patients/', {
                params: {
                    search: searchTerm,
                    page,
                    page_size: pageSize
                }
            })
            return response.data
        }
    })

    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.delete(`patients/${id}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patients'] })
            toast.success("Patient record archived")
        }
    })

    return (
        <div className="space-y-6 animate-in fade-in duration-500 max-w-[1600px] mx-auto px-4">
            {/* Page Header */}
            <div className="flex justify-between items-center bg-white/40 backdrop-blur-md p-6 rounded-[28px] border border-white">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#00A8E8] text-white flex items-center justify-center shadow-lg shadow-blue-100">
                        <Users size={24} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-[#0A1D37] tracking-tight">Clinical Registry</h1>
                        <p className="text-[10px] font-black text-[#00A8E8] uppercase tracking-[0.2em] mt-0.5">Management Control</p>
                    </div>
                </div>

                <Button
                    onClick={() => navigate('/patients/new')}
                    className="bg-[#00A8E8] hover:bg-[#0096D1] text-white px-8 h-12 rounded-xl flex items-center gap-3 shadow-xl shadow-blue-100 transition-all font-black text-[11px] uppercase tracking-widest"
                >
                    <Plus size={20} />
                    New Patient
                </Button>
            </div>

            {/* Global Search Interface - High Fidelity Pill Design */}
            <div className="relative group max-w-5xl mx-auto w-full">
                <div className="absolute inset-y-0 left-8 flex items-center pointer-events-none z-10">
                    <Search className="text-[#00A8E8] opacity-60 group-focus-within:opacity-100 transition-opacity" size={22} />
                </div>
                <Input
                    placeholder="Search clinical registry (name, phone, ID number, residence)..."
                    className="pl-20 h-16 bg-white border-0 rounded-full text-md font-black text-[#0A1D37] placeholder:text-gray-300 focus:ring-0 shadow-xl shadow-blue-900/5 transition-all focus:shadow-blue-900/10"
                    value={searchTerm}
                    onChange={(e) => {
                        setSearchTerm(e.target.value)
                        setPage(1)
                    }}
                />
            </div>

            {/* Core Patient Data Ledger */}
            <Card className="border-0 shadow-2xl shadow-blue-900/5 overflow-hidden rounded-[32px] bg-white">
                <CardHeader className="px-8 py-6 border-b border-gray-50/80 flex flex-row items-center justify-between bg-slate-50/30">
                    <CardTitle className="text-lg font-black text-[#0A1D37] tracking-tight">Patient List</CardTitle>
                    <div className="flex items-center gap-4">
                        <span className="bg-[#f0f9ff] text-[#00A8E8] text-[9px] font-black uppercase tracking-[0.15em] px-5 py-2.5 rounded-2xl border border-[#00A8E8]/10 shadow-sm animate-in zoom-in-50 duration-500">
                            {patients?.count || 0} patient(s) found
                        </span>
                    </div>
                </CardHeader>

                <CardContent className="p-0">
                    <div className="w-full">
                        <table className="w-full table-fixed divide-y divide-gray-50/50">
                            <thead className="bg-[#FAFBFC] text-[9px] font-black text-gray-400 uppercase tracking-widest">
                                <tr>
                                    <th className="w-[6%] px-6 py-5 text-left">NO.</th>
                                    <th className="w-[20%] px-6 py-5 text-left">NAME</th>
                                    <th className="w-[10%] px-6 py-5 text-left">ID NUMBER</th>
                                    <th className="w-[12%] px-6 py-5 text-left">PHONE</th>
                                    <th className="w-[12%] px-6 py-5 text-left">RESIDENCE</th>
                                    <th className="w-[12%] px-6 py-5 text-center">INSURANCE</th>
                                    <th className="w-[12%] px-6 py-5 text-left">CREATED</th>
                                    <th className="w-[16%] px-6 py-5 text-right">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50/50">
                                {isLoading ? (
                                    <tr><td colSpan={8} className="py-32 text-center font-black text-gray-300 uppercase tracking-[0.3em] italic animate-pulse">Syncing clinical ledger...</td></tr>
                                ) : (
                                    patients?.results?.map((p: any) => (
                                        <tr key={p.id} className="group hover:bg-[#F8FAFC]/80 transition-all duration-300">
                                            <td className="px-6 py-5 font-black text-[#0A1D37] text-[11px] tracking-tighter">P-{p.id.toString().padStart(5, '0')}</td>
                                            <td className="px-6 py-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#E0F2FE] to-white flex items-center justify-center text-[#00A8E8] font-black text-xs uppercase shadow-sm border border-blue-50 group-hover:scale-105 transition-transform shrink-0">
                                                        {p.first_name[0]}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-black text-[#0A1D37] text-[12px] leading-none truncate capitalize mb-1">{p.first_name} {p.last_name}</p>
                                                        <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">{p.gender}, {p.age} yrs</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 font-bold text-[#0A1D37] text-[11px] truncate">{p.id_number || '-'}</td>
                                            <td className="px-6 py-5 font-bold text-[#0A1D37] text-[11px] whitespace-nowrap">{p.phone_number}</td>
                                            <td className="px-6 py-5 font-bold text-[#0A1D37] text-[11px] capitalize truncate">{p.residence || '-'}</td>
                                            <td className="px-6 py-5 text-center">
                                                {p.insurance_name ? (
                                                    <span className="bg-[#f0f9ff]/50 text-[#00A8E8] text-[8.5px] font-black uppercase tracking-tight px-3 py-1.5 rounded-full border border-blue-100/50 whitespace-nowrap">
                                                        {p.insurance_name}
                                                    </span>
                                                ) : <span className="text-gray-200 font-bold text-[10px]">-</span>}
                                            </td>
                                            <td className="px-6 py-5 text-gray-400 font-bold text-[11px] whitespace-nowrap">{new Date(p.created).toLocaleDateString('en-GB')}</td>
                                            <td className="px-6 py-5 text-right">
                                                <div className="flex justify-end gap-2 pr-2">
                                                    <PermissionGuard permission="can_access_patient_details" mode="hide">
                                                        <Button
                                                            onClick={() => navigate(`/patients/${p.id}`)}
                                                            variant="outline"
                                                            className="h-11 w-11 rounded-2xl bg-white border border-gray-200 flex items-center justify-center text-gray-500 hover:text-[#00A8E8] hover:border-[#E0F2FE] hover:bg-[#f0f9ff]/50 transition-all shadow-sm shrink-0"
                                                        >
                                                            <Eye size={22} strokeWidth={2.5} />
                                                        </Button>
                                                    </PermissionGuard>
                                                    <Button
                                                        onClick={() => {
                                                            setSelectedPatientId(p.id)
                                                            setIsEditOpen(true)
                                                        }}
                                                        variant="outline"
                                                        className="h-11 w-11 rounded-2xl bg-white border-[#E0F2FE] flex items-center justify-center text-[#00A8E8] hover:bg-[#00A8E8] hover:text-white transition-all shadow-sm shadow-blue-50 shrink-0"
                                                    >
                                                        <Edit size={22} strokeWidth={2.5} />
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        onClick={() => {
                                                            if (confirm("Permanently archive this patient record?")) deleteMutation.mutate(p.id)
                                                        }}
                                                        className="h-11 w-11 rounded-2xl bg-white border-rose-100 flex items-center justify-center text-rose-500 hover:bg-rose-500 hover:text-white transition-all shadow-sm shadow-red-50 shrink-0"
                                                    >
                                                        <Trash size={22} strokeWidth={2.5} />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Integrated Pagination and Layout Controls */}
                    {patients?.count > 0 && (
                        <div className="px-8 py-6 bg-slate-50/50 border-t border-gray-50 flex flex-col md:flex-row items-center justify-between gap-6">
                            <div className="flex items-center gap-6">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-r border-gray-200 pr-6">
                                    Showing <span className="text-[#0A1D37]">{patients?.results?.length}</span> of <span className="text-[#0A1D37]">{patients?.count}</span> total patients
                                </p>

                                <div className="flex items-center gap-2">
                                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-tight">Show results:</span>
                                    <Select
                                        value={pageSize}
                                        onValueChange={(val) => {
                                            setPageSize(val)
                                            setPage(1)
                                        }}
                                    >
                                        <SelectTrigger className="w-[70px] h-8 rounded-lg bg-white border-gray-100 text-[11px] font-black text-[#0A1D37] focus:ring-0">
                                            <SelectValue placeholder="20" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="20" className="text-[11px] font-bold">20</SelectItem>
                                            <SelectItem value="50" className="text-[11px] font-bold">50</SelectItem>
                                            <SelectItem value="100" className="text-[11px] font-bold">100</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shadow-sm rounded-xl p-1 bg-white border border-gray-100">
                                <Button
                                    variant="ghost" size="sm"
                                    disabled={!patients?.previous}
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    className="h-9 w-9 rounded-lg p-0 text-gray-400 hover:text-[#00A8E8] hover:bg-blue-50 transition-all disabled:opacity-20"
                                >
                                    <ChevronLeft size={18} />
                                </Button>

                                <div className="flex items-center px-4 border-x border-gray-50">
                                    <span className="text-[10px] font-black text-[#0A1D37] tracking-widest">PAGE {page}</span>
                                </div>

                                <Button
                                    variant="ghost" size="sm"
                                    disabled={!patients?.next}
                                    onClick={() => setPage(p => p + 1)}
                                    className="h-9 w-9 rounded-lg p-0 text-[#00A8E8] hover:bg-blue-50 transition-all disabled:opacity-20"
                                >
                                    <ChevronRight size={18} />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <EditPatientDialog
                open={isEditOpen}
                onOpenChange={setIsEditOpen}
                patientId={selectedPatientId}
            />
        </div>
    )
}

export default PatientsPage
