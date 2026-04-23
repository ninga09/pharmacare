import React, { useState, useEffect } from 'react'
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query'
import {
    Save,
    X,
    User,
    Shield,
    FileText,
    Users,
    ChevronDown,
    Loader2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import api from '@/api/axios'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface EditPatientDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    patientId: number | null
}

const EditPatientDialog = ({ open, onOpenChange, patientId }: EditPatientDialogProps) => {
    const queryClient = useQueryClient()
    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        gender: '',
        date_of_birth: '',
        id_number: '',
        phone_number: '',
        email: '',
        residence: '',
        address: '',
        nok_name: '',
        nok_phone: '',
        nok_relationship: '',
        insurance_name: '',
        insurance_number: '',
        notes: ''
    })

    const { data: patient, isLoading: isFetching } = useQuery({
        queryKey: ['patient', patientId],
        queryFn: async () => {
            if (!patientId) return null
            const res = await api.get(`patients/${patientId}/`)
            return res.data
        },
        enabled: !!patientId && open
    })

    useEffect(() => {
        if (patient) {
            setFormData({
                first_name: patient.first_name || '',
                last_name: patient.last_name || '',
                gender: patient.gender || '',
                date_of_birth: patient.date_of_birth || '',
                id_number: patient.id_number || '',
                phone_number: patient.phone_number || '',
                email: patient.email || '',
                residence: patient.residence || '',
                address: patient.address || '',
                nok_name: patient.nok_name || '',
                nok_phone: patient.nok_phone || '',
                nok_relationship: patient.nok_relationship || '',
                insurance_name: patient.insurance_name || '',
                insurance_number: patient.insurance_number || '',
                notes: patient.notes || ''
            })
        }
    }, [patient])

    const mutation = useMutation({
        mutationFn: async (data: any) => {
            return await api.patch(`patients/${patientId}/`, data)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patients'] })
            queryClient.invalidateQueries({ queryKey: ['patient', patientId] })
            toast.success("Patient details updated successfully")
            onOpenChange(false)
        },
        onError: (err: any) => {
            console.error("Update Patient Error:", err.response?.data)
            toast.error("Failed to update patient details")
        }
    })

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault()
        mutation.mutate(formData)
    }

    const SectionHeader = ({ icon: Icon, title, color }: any) => (
        <div className="flex flex-col mb-4">
            <div className="flex items-center gap-3 mb-2">
                <Icon size={16} className={color} />
                <h3 className="text-xs font-black text-[#0A1D37] tracking-tight">{title}</h3>
            </div>
            <div className={cn("h-[1px] w-full bg-gray-100", color.replace('text-', 'bg-'))}></div>
        </div>
    )

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl p-0 overflow-hidden border-0 rounded-[32px] shadow-2xl">
                <DialogHeader className="p-8 bg-slate-50/50 border-b border-gray-100">
                    <DialogTitle className="text-2xl font-black text-[#0A1D37] tracking-tighter">Edit Patient Details</DialogTitle>
                    <div className="sr-only">Form to update patient information including personal details and insurance.</div>
                </DialogHeader>

                <form onSubmit={handleSave} className="overflow-y-auto max-h-[75vh]">
                    <div className="p-8 space-y-8">
                        {isFetching ? (
                            <div className="py-20 flex flex-col items-center justify-center gap-4">
                                <Loader2 className="animate-spin text-[#00A8E8]" size={40} />
                                <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Loading Patient Data...</p>
                            </div>
                        ) : (
                            <>
                                {/* 1. Personal Information */}
                                <div className="space-y-6">
                                    <SectionHeader icon={FileText} title="Personal Information" color="text-[#00A8E8]" />
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">First Name</Label>
                                            <Input
                                                className="h-12 bg-gray-50/50 border-gray-100 rounded-xl font-bold"
                                                required
                                                value={formData.first_name}
                                                onChange={e => setFormData({ ...formData, first_name: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">Last Name</Label>
                                            <Input
                                                className="h-12 bg-gray-50/50 border-gray-100 rounded-xl font-bold"
                                                required
                                                value={formData.last_name}
                                                onChange={e => setFormData({ ...formData, last_name: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-6">
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">Gender</Label>
                                            <select
                                                required
                                                className="w-full h-12 px-4 bg-gray-50/50 border border-gray-100 rounded-xl font-bold text-sm outline-none"
                                                value={formData.gender}
                                                onChange={e => setFormData({ ...formData, gender: e.target.value })}
                                            >
                                                <option value="">-- Select --</option>
                                                <option>Male</option>
                                                <option>Female</option>
                                                <option>Other</option>
                                            </select>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">Date of Birth</Label>
                                            <Input
                                                type="date"
                                                className="h-12 bg-gray-50/50 border-gray-100 rounded-xl font-bold"
                                                value={formData.date_of_birth}
                                                onChange={e => setFormData({ ...formData, date_of_birth: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">ID Number</Label>
                                            <Input
                                                className="h-12 bg-gray-50/50 border-gray-100 rounded-xl font-bold"
                                                value={formData.id_number}
                                                onChange={e => setFormData({ ...formData, id_number: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-6">
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">Phone</Label>
                                            <Input
                                                required
                                                className="h-12 bg-gray-50/50 border-gray-100 rounded-xl font-bold"
                                                value={formData.phone_number}
                                                onChange={e => setFormData({ ...formData, phone_number: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">Email</Label>
                                            <Input
                                                className="h-12 bg-gray-50/50 border-gray-100 rounded-xl font-bold"
                                                value={formData.email}
                                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">Residence</Label>
                                            <Input
                                                className="h-12 bg-gray-50/50 border-gray-100 rounded-xl font-bold"
                                                value={formData.residence}
                                                onChange={e => setFormData({ ...formData, residence: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* 2. Next of Kin */}
                                <div className="space-y-6">
                                    <SectionHeader icon={Users} title="Next of Kin" color="text-orange-500" />
                                    <div className="grid grid-cols-3 gap-6">
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">NOK Name</Label>
                                            <Input
                                                className="h-12 bg-gray-50/50 border-gray-100 rounded-xl font-bold"
                                                value={formData.nok_name}
                                                onChange={e => setFormData({ ...formData, nok_name: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">NOK Phone</Label>
                                            <Input
                                                className="h-12 bg-gray-50/50 border-gray-100 rounded-xl font-bold"
                                                value={formData.nok_phone}
                                                onChange={e => setFormData({ ...formData, nok_phone: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">Relationship</Label>
                                            <select
                                                className="w-full h-12 px-4 bg-gray-50/50 border border-gray-100 rounded-xl font-bold text-sm outline-none"
                                                value={formData.nok_relationship}
                                                onChange={e => setFormData({ ...formData, nok_relationship: e.target.value })}
                                            >
                                                <option value="">-- Select --</option>
                                                <option>Parent</option>
                                                <option>Spouse</option>
                                                <option>Sibling</option>
                                                <option>Guardian</option>
                                                <option>Other</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                {/* 3. Insurance */}
                                <div className="space-y-6">
                                    <SectionHeader icon={Shield} title="Insurance Information" color="text-green-500" />
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">Insurance Provider</Label>
                                            <select
                                                className="w-full h-12 px-4 bg-gray-50/50 border border-gray-100 rounded-xl font-bold text-sm outline-none"
                                                value={formData.insurance_name}
                                                onChange={e => setFormData({ ...formData, insurance_name: e.target.value })}
                                            >
                                                <option value="">-- None --</option>
                                                <option>NHIF</option>
                                                <option>Social Health Authority</option>
                                                <option>Jubilee Insurance</option>
                                                <option>CIC Insurance</option>
                                                <option>Madison Insurance</option>
                                                <option>First Assurance</option>
                                                <option>Old Mutual Insurance</option>
                                                <option>General Assurance</option>
                                                <option>Liaison</option>
                                                <option>Britam Insurance</option>
                                                <option>Sanlam Insurance</option>
                                                <option>Equity Bank</option>
                                                <option>Cooperative Bank</option>
                                                <option>KenGen</option>
                                                <option>KCB</option>
                                                <option>Cigna</option>
                                                <option>AAR Insurance</option>
                                                <option>MUA Insurance</option>
                                                <option>MTN</option>
                                                <option>Heritage Insurance</option>
                                                <option>SAHAM Insurance</option>
                                                <option>Minet</option>
                                                <option>APA Insurance</option>
                                                <option>Kenya Alliance</option>
                                                <option>Pioneer Insurance</option>
                                                <option>NSSF</option>
                                                <option>Resolution Insurance</option>
                                                <option>PACIS Insurance</option>
                                                <option>Private Insurance (Other)</option>
                                            </select>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-[10px] font-black uppercase text-gray-400 ml-1">Insurance No.</Label>
                                            <Input
                                                className="h-12 bg-gray-50/50 border-gray-100 rounded-xl font-bold"
                                                value={formData.insurance_number}
                                                onChange={e => setFormData({ ...formData, insurance_number: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <DialogFooter className="p-8 bg-slate-50 border-t border-gray-100 flex gap-3">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            className="h-12 px-8 rounded-xl font-bold text-gray-400"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={mutation.isPending || isFetching}
                            className="h-12 px-10 bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-xl font-black shadow-lg shadow-blue-100 flex items-center gap-2"
                        >
                            {mutation.isPending ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                            Update Patient
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default EditPatientDialog
