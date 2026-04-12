import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
    ArrowLeft,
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
import api from '@/api/axios'
import { cn } from '@/lib/utils'

const NewPatientPage = () => {
    const navigate = useNavigate()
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

    const mutation = useMutation({
        mutationFn: async (data: any) => {
            try {
                const res = await api.post('patients/', data)
                // Automatically add to waiting room
                await api.post('appointments/waiting-room/', {
                    patient: res.data.id,
                    status: 'WAITING'
                })
                return res.data
            } catch (err: any) {
                console.error("DEBUG Clinical Intake Error:", err.response?.data)
                throw err
            }
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['patients'] })
            queryClient.invalidateQueries({ queryKey: ['waiting-room'] })
            navigate(`/patients/${data.id}?created=true`)
        }
    })

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault()
        mutation.mutate(formData)
    }

    const SectionHeader = ({ icon: Icon, title, color }: any) => (
        <div className="flex flex-col mb-6">
            <div className="flex items-center gap-3 mb-3">
                <Icon size={18} className={color} />
                <h3 className="text-sm font-black text-[#0A1D37] tracking-tight">{title}</h3>
            </div>
            <div className={cn("h-[2px] w-full bg-gray-100", color.replace('text-', 'bg-'))}></div>
        </div>
    )

    return (
        <div className="space-y-8 animate-in fade-in duration-500 max-w-6xl mx-auto pb-20">
            {/* Header */}
            <div className="flex justify-between items-center">
                <h1 className="text-4xl font-extrabold text-[#0A1D37] tracking-tighter">New Patient</h1>
                <Button
                    variant="outline"
                    onClick={() => navigate('/patients')}
                    className="h-11 rounded-xl border-gray-200 text-gray-500 font-bold px-6 shadow-sm hover:bg-white"
                >
                    <ArrowLeft size={18} className="mr-2" />
                    Back
                </Button>
            </div>

            <form onSubmit={handleSave} className="space-y-10">
                {/* 1. Personal Information */}
                <div className="bg-white rounded-[40px] shadow-xl shadow-gray-200/50 p-10 space-y-8 border border-gray-50">
                    <SectionHeader icon={FileText} title="Personal Information" color="text-[#00A8E8]" />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <Label className="ml-4">First Name</Label>
                            <Input
                                className="h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37] placeholder:text-gray-200"
                                required
                                value={formData.first_name}
                                onChange={e => setFormData({ ...formData, first_name: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="ml-4">Last Name</Label>
                            <Input
                                className="h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37] placeholder:text-gray-200"
                                required
                                value={formData.last_name}
                                onChange={e => setFormData({ ...formData, last_name: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="space-y-2">
                            <Label className="ml-4">Gender</Label>
                            <div className="relative">
                                <select
                                    required
                                    className="w-full h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37] appearance-none outline-none"
                                    value={formData.gender}
                                    onChange={e => setFormData({ ...formData, gender: e.target.value })}
                                >
                                    <option value="">-- Select --</option>
                                    <option>Male</option>
                                    <option>Female</option>
                                    <option>Other</option>
                                </select>
                                <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="ml-4">Date of Birth</Label>
                            <Input
                                type="date"
                                required
                                className="h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37]"
                                value={formData.date_of_birth}
                                onChange={e => setFormData({ ...formData, date_of_birth: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="ml-4">ID Number</Label>
                            <Input
                                placeholder="National ID / Passport"
                                className="h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37] placeholder:text-gray-200"
                                value={formData.id_number}
                                onChange={e => setFormData({ ...formData, id_number: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="space-y-2">
                            <Label className="ml-4">Phone</Label>
                            <Input
                                required
                                className="h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37]"
                                placeholder="07XX XXX XXX"
                                value={formData.phone_number}
                                onChange={e => setFormData({ ...formData, phone_number: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="ml-4">Email</Label>
                            <Input
                                className="h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37]"
                                placeholder="patient@example.com"
                                value={formData.email}
                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="ml-4">Residence</Label>
                            <Input
                                className="h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37]"
                                placeholder="e.g. Upper Hill"
                                value={formData.residence}
                                onChange={e => setFormData({ ...formData, residence: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="ml-4">Address</Label>
                        <textarea
                            className="w-full min-h-[120px] p-6 bg-[#F8F9FA] border-0 rounded-[32px] font-bold text-[#0A1D37] outline-none placeholder:text-gray-200"
                            placeholder="Complete physical address..."
                            value={formData.address}
                            onChange={e => setFormData({ ...formData, address: e.target.value })}
                        />
                    </div>
                </div>

                {/* 2. Next of Kin */}
                <div className="bg-white rounded-[40px] shadow-xl shadow-gray-200/50 p-10 space-y-8 border border-gray-50">
                    <SectionHeader icon={Users} title="Next of Kin" color="text-orange-500" />
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="space-y-2">
                            <Label className="ml-4">Full Name</Label>
                            <Input
                                placeholder="Next of kin full name"
                                className="h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37] placeholder:text-gray-200"
                                value={formData.nok_name}
                                onChange={e => setFormData({ ...formData, nok_name: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="ml-4">Phone Number</Label>
                            <Input
                                placeholder="Next of kin phone"
                                className="h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37] placeholder:text-gray-200"
                                value={formData.nok_phone}
                                onChange={e => setFormData({ ...formData, nok_phone: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="ml-4">Relationship</Label>
                            <div className="relative">
                                <select
                                    className="w-full h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37] appearance-none outline-none"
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
                                <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. Insurance */}
                <div className="bg-white rounded-[40px] shadow-xl shadow-gray-200/50 p-10 space-y-8 border border-gray-50">
                    <SectionHeader icon={Shield} title="Insurance" color="text-green-500" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                            <Label className="ml-4">Insurance Type</Label>
                            <div className="relative">
                                <select
                                    className="w-full h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37] appearance-none outline-none"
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
                                <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="ml-4">Insurance Number</Label>
                            <Input
                                className="h-14 px-6 bg-[#F8F9FA] border-0 rounded-2xl font-bold text-[#0A1D37] placeholder:text-gray-200"
                                placeholder="Policy or member number"
                                value={formData.insurance_number}
                                onChange={e => setFormData({ ...formData, insurance_number: e.target.value })}
                            />
                        </div>
                    </div>
                </div>

                {/* 4. Additional Notes */}
                <div className="bg-white rounded-[40px] shadow-xl shadow-gray-200/50 p-10 space-y-8 border border-gray-50">
                    <SectionHeader icon={FileText} title="Additional Notes" color="text-[#00A8E8]" />
                    <div className="space-y-2">
                        <textarea
                            className="w-full min-h-[150px] p-8 bg-[#F8F9FA] border-0 rounded-[40px] font-bold text-[#0A1D37] outline-none placeholder:text-gray-300"
                            placeholder="Other observations, medical history hints, etc..."
                            value={formData.notes}
                            onChange={e => setFormData({ ...formData, notes: e.target.value })}
                        />
                    </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex gap-4">
                    <Button
                        type="submit"
                        disabled={mutation.isPending}
                        className="h-16 px-10 bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-3xl font-black shadow-xl shadow-[#00A8E8]/20 flex items-center gap-3 active:scale-95 transition-all text-lg"
                    >
                        {mutation.isPending ? <Loader2 className="animate-spin" /> : <Save size={24} />}
                        Save Patient
                    </Button>
                    <Button
                        type="button"
                        onClick={() => navigate('/patients')}
                        className="h-16 px-10 bg-[#f8f9fa] hover:bg-gray-100 text-[#0A1D37] rounded-3xl font-black transition-all text-lg"
                    >
                        Cancel
                    </Button>
                </div>
            </form>
        </div>
    )
}

export default NewPatientPage
