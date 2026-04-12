import React, { useState, useEffect } from 'react';
import {
    X, Printer, Save, User, Clipboard, Activity,
    AlertCircle, Heart, Stethoscope, Baby, Shield, Info,
    CheckCircle2, XCircle, AlertTriangle, MonitorPlay
} from 'lucide-react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { ScrollArea } from "@/components/ui/scroll-area";
import api from '@/api/axios';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface MedicalRecordDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    patient: any;
    clinicalRecord: any;
}

const SectionHeader = ({ icon: Icon, title, color = "bg-teal-50" }: { icon: any, title: string, color?: string }) => (
    <div className={cn("flex items-center gap-3 p-4 rounded-xl mb-6", color)}>
        <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-teal-600">
            <Icon size={18} />
        </div>
        <h3 className="text-sm font-black text-teal-900 uppercase tracking-widest">{title}</h3>
    </div>
);

const FieldGroup = ({ label, children, className }: { label: string, children: React.ReactNode, className?: string }) => (
    <div className={cn("space-y-2", className)}>
        <Label className="text-[10px] uppercase font-black text-slate-400 tracking-widest pl-1">{label}</Label>
        {children}
    </div>
);

const ToggleTag = ({ label, active, onClick, activeClass = "bg-red-50 text-red-600 border-red-100", inactiveClass = "bg-slate-50 text-slate-400 border-slate-100" }: {
    label: string;
    active: boolean;
    onClick?: () => void;
    activeClass?: string;
    inactiveClass?: string;
}) => (
    <button
        type="button"
        onClick={onClick}
        className={cn(
            "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border",
            active ? activeClass : inactiveClass,
            "hover:scale-105 active:scale-95"
        )}
    >
        {label}
    </button>
);

const BooleanTag = ({ value, onClick, trueLabel = "Yes", falseLabel = "No" }: { value: boolean, onClick: () => void, trueLabel?: string, falseLabel?: string }) => (
    <button
        type="button"
        onClick={onClick}
        className={cn(
            "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border",
            value ? "bg-green-50 text-green-600 border-green-100" : "bg-red-50 text-red-600 border-red-100",
            "hover:scale-105 active:scale-95"
        )}
    >
        {value ? trueLabel : falseLabel}
    </button>
);

export const MedicalRecordDialog = ({ isOpen, onOpenChange, patient, clinicalRecord }: MedicalRecordDialogProps) => {
    const queryClient = useQueryClient();
    const [patientForm, setPatientForm] = useState<any>({});
    const [clinicalForm, setClinicalForm] = useState<any>({});

    useEffect(() => {
        if (isOpen && patient) {
            setPatientForm(patient);
        }
        if (isOpen && clinicalRecord) {
            setClinicalForm(clinicalRecord);
        }
    }, [patient, clinicalRecord, isOpen]);

    const updatePatientMutation = useMutation({
        mutationFn: (data: any) => api.patch(`/patients/${patient?.id}/`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient', patient?.id] });
            toast.success("Personal information updated");
        },
        onError: () => toast.error("Failed to update personal info")
    });

    const updateClinicalMutation = useMutation({
        mutationFn: (data: any) => clinicalRecord?.id
            ? api.patch(`/patients/clinical-records/${clinicalRecord.id}/`, data)
            : api.post(`/patients/clinical-records/`, { ...data, patient: patient?.id }),
        onError: () => toast.error("Failed to update clinical record")
    });

    const { data: clinicSettings } = useQuery({
        queryKey: ['clinic-settings'],
        queryFn: () => api.get('/core/clinic-settings/').then(res => {
            const results = Array.isArray(res.data) ? res.data : (res.data.results || []);
            return results[0] || {};
        })
    });

    const handleSave = async () => {
        try {
            // Clean patient data: remove read-only and nested fields
            const patientData = { ...patientForm };
            const patientReadOnly = ['full_name', 'age', 'documents', 'clinical_record', 'created', 'modified', 'photo'];
            patientReadOnly.forEach(key => delete patientData[key]);

            // Clean clinical data: remove read-only and handle nulls
            const clinicalData = { ...clinicalForm };
            const clinicalReadOnly = ['id', 'created', 'modified', 'patient'];
            clinicalReadOnly.forEach(key => delete clinicalData[key]);

            // Handle date fields that might be empty strings
            if (clinicalData.expected_delivery_date === "") clinicalData.expected_delivery_date = null;

            await Promise.all([
                updatePatientMutation.mutateAsync(patientData),
                updateClinicalMutation.mutateAsync(clinicalData)
            ]);
            onOpenChange(false);
        } catch (err: any) {
            console.error("DEBUG Save Error:", err.response?.data || err);
            if (err.response?.data) {
                const errors = err.response.data;
                const errorMsg = Object.keys(errors)
                    .map(key => `${key}: ${errors[key]}`)
                    .join(', ');
                toast.error(`Validation Error: ${errorMsg}`);
            }
        }
    };

    const handlePrint = () => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        printWindow.document.write(`
            <html>
                <head>
                    <title>Medical Record - ${patientForm.first_name || ''} ${patientForm.last_name || ''}</title>
                    <style>
                        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 50px; color: #334155; line-height: 1.5; }
                        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 25px; margin-bottom: 40px; }
                        .clinic-branding h1 { margin: 0; color: #00A8E8; font-size: 28px; font-weight: 800; letter-spacing: -1px; }
                        .clinic-meta { font-size: 11px; color: #64748b; margin-top: 5px; }
                        .patient-summary { background: #f8fafc; padding: 25px; border-radius: 15px; margin-bottom: 40px; }
                        .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
                        .section-title { font-size: 14px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; }
                        .field-label { font-size: 10px; font-weight: 700; color: #94a3b8; text-transform: uppercase; margin-bottom: 2px; }
                        .field-value { font-size: 13px; font-weight: 600; color: #334155; }
                        .history-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-top: 10px; }
                        .history-item { font-size: 11px; display: flex; align-items: center; gap: 8px; }
                        .history-bullet { width: 8px; h: 8px; border-radius: 50%; display: inline-block; }
                        .bullet-true { background: #10b981; }
                        .bullet-false { background: #e2e8f0; }
                        .footer { margin-top: 60px; text-align: center; font-size: 10px; color: #cbd5e1; border-top: 1px solid #f1f5f9; padding-top: 20px; }
                        @media print { body { padding: 20px; } }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <div class="clinic-branding">
                            <h1>${clinicSettings?.name || 'SMILEFLOW CLINICAL'}</h1>
                            <div class="clinic-meta">
                                ${clinicSettings?.address || 'Medical Documentation Center'} | 
                                ${clinicSettings?.city || 'Nairobi'} | 
                                ${clinicSettings?.phone || '+254 7XX XXX XXX'} |
                                ${clinicSettings?.email || ''}
                            </div>
                        </div>
                        <div style="text-align: right">
                            <div class="field-label">Date Generated</div>
                            <div class="field-value">${new Date().toLocaleDateString('en-GB')}</div>
                        </div>
                    </div>

                    <div class="section-title">Patient Demographics</div>
                    <div class="patient-summary">
                        <div class="summary-grid">
                            <div>
                                <div class="field-label">Patient Name</div>
                                <div class="field-value">${patientForm.first_name} ${patientForm.last_name}</div>
                            </div>
                            <div>
                                <div class="field-label">Patient ID</div>
                                <div class="field-value">SF-REC-${patient?.id || '---'}</div>
                            </div>
                            <div>
                                <div class="field-label">Gender</div>
                                <div class="field-value">${patientForm.gender || '---'}</div>
                            </div>
                            <div>
                                <div class="field-label">Contact</div>
                                <div class="field-value">${patientForm.phone_number || '---'}</div>
                            </div>
                        </div>
                    </div>

                    <div class="section-title">Clinical Notes / Chief Complaint</div>
                    <div style="margin-bottom: 40px; font-size: 13px; padding: 10px; border-left: 3px solid #00A8E8; background: #f0f9ff; border-radius: 0 8px 8px 0;">
                        ${clinicalForm.chief_complaint || 'No special clinical complaints recorded for this session.'}
                    </div>

                    <div class="section-title">Medical History Review</div>
                    <div class="history-grid">
                        ${[
                { k: 'heart_problems', l: 'Heart Issues' },
                { k: 'diabetes', l: 'Diabetes' },
                { k: 'asthma', l: 'Asthma' },
                { k: 'epilepsy', l: 'Epilepsy' },
                { k: 'blood_disorders', l: 'Blood Disorders' },
                { k: 'allergy_antibiotics', l: 'Antibiotics' },
                { k: 'allergy_anesthetics', l: 'Anesthetics' },
                { k: 'allergy_aspirin', l: 'Aspirin' },
                { k: 'tuberculosis', l: 'Tuberculosis' }
            ].map(item => `
                            <div class="history-item">
                                <span class="history-bullet ${clinicalForm[item.k] ? 'bullet-true' : 'bullet-false'}"></span>
                                ${item.l}: <strong>${clinicalForm[item.k] ? 'YES' : 'NO'}</strong>
                            </div>
                        `).join('')}
                    </div>

                    <div style="margin-top: 40px;" class="section-title">Other Observations</div>
                    <div class="summary-grid">
                        <div><div class="field-label">Hygiene</div><div class="field-value">${clinicalForm.dental_hygiene || 'Not Specified'}</div></div>
                        <div><div class="field-label">Caries Risk</div><div class="field-value">${clinicalForm.cavities || 'Not Specified'}</div></div>
                    </div>

                    <div class="footer">
                        Electronic Health Record | SmileFlow Version 2.4 | System Generated Document
                    </div>
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
    };

    if (!isOpen || !patient) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl h-[90vh] p-0 flex flex-col border-0 shadow-2xl rounded-[32px] overflow-hidden bg-white">
                <DialogHeader className="p-8 bg-white border-b border-gray-50 shrink-0 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-white shadow-xl shadow-slate-200">
                            <Clipboard size={22} />
                        </div>
                        <div>
                            <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight">
                                Medical Record — <span className="text-slate-400 font-bold">{patient?.full_name || 'Unknown Patient'}</span>
                            </DialogTitle>
                            <DialogDescription className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mt-1">
                                Patient Electronic Health Record (EHR)
                            </DialogDescription>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 pr-8">
                        <Button
                            onClick={handlePrint}
                            variant="outline"
                            className="h-10 rounded-xl border-slate-100 text-slate-500 font-bold text-xs gap-2 px-6"
                        >
                            <Printer size={16} /> Print
                        </Button>
                        <button onClick={() => onOpenChange(false)} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-all">
                            <X size={20} />
                        </button>
                    </div>
                </DialogHeader>

                <ScrollArea className="flex-1 p-8">
                    <div className="space-y-12 max-w-4xl mx-auto pb-12">

                        {/* 1. Personal Information */}
                        <section className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <SectionHeader icon={User} title="Personal Information" />

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                <FieldGroup label="First Name">
                                    <Input value={patientForm.first_name || ''} onChange={e => setPatientForm({ ...patientForm, first_name: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold text-slate-700" />
                                </FieldGroup>
                                <FieldGroup label="Last Name">
                                    <Input value={patientForm.last_name || ''} onChange={e => setPatientForm({ ...patientForm, last_name: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold text-slate-700" />
                                </FieldGroup>
                                <FieldGroup label="Gender">
                                    <select
                                        value={patientForm.gender || ''}
                                        onChange={e => setPatientForm({ ...patientForm, gender: e.target.value })}
                                        className="w-full h-12 rounded-xl bg-slate-50/50 border border-slate-100 font-bold text-slate-700 px-4 outline-none focus:ring-2 focus:ring-slate-100"
                                    >
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </FieldGroup>
                                <FieldGroup label="Date of Birth">
                                    <Input type="date" value={patientForm.date_of_birth || ''} onChange={e => setPatientForm({ ...patientForm, date_of_birth: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold text-slate-700" />
                                </FieldGroup>
                                <FieldGroup label="Phone">
                                    <Input value={patientForm.phone_number || ''} onChange={e => setPatientForm({ ...patientForm, phone_number: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold text-slate-700" />
                                </FieldGroup>
                                <FieldGroup label="Email">
                                    <Input value={patientForm.email || ''} onChange={e => setPatientForm({ ...patientForm, email: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold text-slate-700" />
                                </FieldGroup>
                                <FieldGroup label="ID Number">
                                    <Input value={patientForm.id_number || ''} onChange={e => setPatientForm({ ...patientForm, id_number: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold text-slate-700" />
                                </FieldGroup>
                                <FieldGroup label="Residence">
                                    <Input value={patientForm.residence || ''} onChange={e => setPatientForm({ ...patientForm, residence: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold text-slate-700" />
                                </FieldGroup>
                                <FieldGroup label="Address" className="md:col-span-2 lg:col-span-3">
                                    <textarea
                                        value={patientForm.address || ''}
                                        onChange={e => setPatientForm({ ...patientForm, address: e.target.value })}
                                        className="w-full h-24 p-4 rounded-xl bg-slate-50/50 border border-slate-100 font-bold text-slate-700 outline-none resize-none focus:ring-2 focus:ring-slate-100"
                                    />
                                </FieldGroup>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                                <FieldGroup label="Next of Kin">
                                    <Input value={patientForm.nok_name || ''} onChange={e => setPatientForm({ ...patientForm, nok_name: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold" />
                                </FieldGroup>
                                <FieldGroup label="Kin Phone">
                                    <Input value={patientForm.nok_phone || ''} onChange={e => setPatientForm({ ...patientForm, nok_phone: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold" />
                                </FieldGroup>
                                <FieldGroup label="Relationship">
                                    <select
                                        value={patientForm.nok_relationship || ''}
                                        onChange={e => setPatientForm({ ...patientForm, nok_relationship: e.target.value })}
                                        className="w-full h-12 rounded-xl bg-slate-50/50 border border-slate-100 font-bold px-4 outline-none"
                                    >
                                        <option value="">Select...</option>
                                        <option value="Parent">Parent</option>
                                        <option value="Spouse">Spouse</option>
                                        <option value="Sibling">Sibling</option>
                                        <option value="Friend">Friend</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </FieldGroup>
                                <FieldGroup label="Insurance Type">
                                    <select
                                        value={patientForm.insurance_name || ''}
                                        onChange={e => setPatientForm({ ...patientForm, insurance_name: e.target.value })}
                                        className="w-full h-12 rounded-xl bg-slate-50/50 border border-slate-100 font-bold px-4 outline-none"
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
                                </FieldGroup>
                                <FieldGroup label="Insurance #">
                                    <Input value={patientForm.insurance_number || ''} onChange={e => setPatientForm({ ...patientForm, insurance_number: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold" />
                                </FieldGroup>
                                <FieldGroup label="Medical Notes">
                                    <Input value={patientForm.notes || ''} onChange={e => setPatientForm({ ...patientForm, notes: e.target.value })} className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold text-xs" />
                                </FieldGroup>
                            </div>
                        </section>

                        {/* 2. Chief Complaint */}
                        <section className="space-y-6">
                            <SectionHeader icon={AlertCircle} title="Chief Complaint" color="bg-amber-50" />
                            <div className="p-1 rounded-2xl bg-amber-50/30 border border-amber-100 shadow-sm">
                                <textarea
                                    value={clinicalForm.chief_complaint || ''}
                                    onChange={e => setClinicalForm({ ...clinicalForm, chief_complaint: e.target.value })}
                                    placeholder="Patient's primary reason for visit..."
                                    className="w-full h-24 p-5 rounded-2xl bg-white border-0 font-bold text-amber-900 outline-none resize-none placeholder:text-amber-200"
                                />
                            </div>
                        </section>

                        {/* 3. Medical History */}
                        <section className="space-y-6">
                            <SectionHeader icon={Heart} title="Medical History" color="bg-rose-50" />

                            <div className="space-y-8 bg-slate-50/30 p-8 rounded-[32px] border border-slate-50 shadow-inner">
                                <div className="space-y-3">
                                    <Label className="text-[10px] uppercase font-black text-slate-400 tracking-widest pl-1">Conditions</Label>
                                    <div className="flex flex-wrap gap-2">
                                        {[
                                            { key: 'blood_disorders', label: 'Blood Disorders' },
                                            { key: 'epilepsy', label: 'Epilepsy' },
                                            { key: 'tuberculosis', label: 'Tuberculosis' },
                                            { key: 'diabetes', label: 'Diabetes' },
                                            { key: 'heart_problems', label: 'Heart Problems' },
                                            { key: 'kidney_problems', label: 'Kidney Problems' },
                                            { key: 'asthma', label: 'Asthma' },
                                            { key: 'liver_conditions', label: 'Liver Conditions' },
                                            { key: 'pneumonia', label: 'Pneumonia' },
                                            { key: 'rheumatism', label: 'Rheumatism' },
                                        ].map(cond => (
                                            <ToggleTag
                                                key={cond.key}
                                                label={cond.label}
                                                active={!!clinicalForm[cond.key]}
                                                onClick={() => setClinicalForm({ ...clinicalForm, [cond.key]: !clinicalForm[cond.key] })}
                                            />
                                        ))}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <FieldGroup label="Under Medical Supervision">
                                        <BooleanTag
                                            value={!!clinicalForm.under_medical_supervision}
                                            onClick={() => setClinicalForm({ ...clinicalForm, under_medical_supervision: !clinicalForm.under_medical_supervision })}
                                        />
                                    </FieldGroup>
                                    <FieldGroup label="Current Prescriptions">
                                        <Input
                                            value={clinicalForm.current_prescriptions || ''}
                                            onChange={e => setClinicalForm({ ...clinicalForm, current_prescriptions: e.target.value })}
                                            placeholder="None"
                                            className="h-11 rounded-xl bg-white border-slate-100 font-bold"
                                        />
                                    </FieldGroup>
                                    <FieldGroup label="Dental-Related Medications">
                                        <BooleanTag
                                            value={!!clinicalForm.taking_medications_dental}
                                            onClick={() => setClinicalForm({ ...clinicalForm, taking_medications_dental: !clinicalForm.taking_medications_dental })}
                                        />
                                    </FieldGroup>
                                    <div className="grid grid-cols-2 gap-4">
                                        <FieldGroup label="Pregnant">
                                            <BooleanTag
                                                value={!!clinicalForm.is_pregnant}
                                                onClick={() => setClinicalForm({ ...clinicalForm, is_pregnant: !clinicalForm.is_pregnant })}
                                            />
                                        </FieldGroup>
                                        {clinicalForm.is_pregnant && (
                                            <FieldGroup label="Due Date">
                                                <Input
                                                    type="date"
                                                    value={clinicalForm.expected_delivery_date || ''}
                                                    onChange={e => setClinicalForm({ ...clinicalForm, expected_delivery_date: e.target.value })}
                                                    className="h-11 rounded-xl bg-white border-slate-100 font-bold"
                                                />
                                            </FieldGroup>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* 4. Allergies */}
                        <section className="space-y-6">
                            <SectionHeader icon={Shield} title="Allergies" color="bg-orange-50" />
                            <div className="space-y-6 border border-slate-100 p-8 rounded-[32px]">
                                <div className="flex flex-wrap gap-2">
                                    {[
                                        { key: 'allergy_anesthetics', label: 'Local Anesthetics' },
                                        { key: 'allergy_aspirin', label: 'Aspirin' },
                                        { key: 'allergy_barbiturates', label: 'Barbiturates' },
                                        { key: 'allergy_iodine', label: 'Iodine Derivatives' },
                                        { key: 'allergy_antibiotics', label: 'Antibiotics' },
                                        { key: 'allergy_sulphur', label: 'Sulphur' },
                                    ].map(all => (
                                        <ToggleTag
                                            key={all.key}
                                            label={all.label}
                                            active={!!clinicalForm[all.key]}
                                            onClick={() => setClinicalForm({ ...clinicalForm, [all.key]: !clinicalForm[all.key] })}
                                            activeClass="bg-orange-50 text-orange-600 border-orange-100"
                                        />
                                    ))}
                                </div>
                                <FieldGroup label="Other Allergies">
                                    <Input
                                        value={clinicalForm.other_allergies || ''}
                                        onChange={e => setClinicalForm({ ...clinicalForm, other_allergies: e.target.value })}
                                        placeholder="Add any other allergies..."
                                        className="h-12 rounded-xl bg-slate-50/50 border-slate-100 font-bold"
                                    />
                                </FieldGroup>
                            </div>
                        </section>

                        {/* 5. Dental History */}
                        <section className="space-y-6">
                            <SectionHeader icon={MonitorPlay} title="Dental History" color="bg-indigo-50" />
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8 bg-indigo-50/10 p-8 rounded-[32px] border border-indigo-50 shadow-inner">
                                <FieldGroup label="Visited a dentist before" className="flex items-center justify-between space-y-0 h-11">
                                    <BooleanTag value={!!clinicalForm.visited_dentist_before} onClick={() => setClinicalForm({ ...clinicalForm, visited_dentist_before: !clinicalForm.visited_dentist_before })} />
                                </FieldGroup>
                                <FieldGroup label="Facial injuries / Fractures" className="flex items-center justify-between space-y-0 h-11">
                                    <BooleanTag value={!!clinicalForm.facial_injuries} onClick={() => setClinicalForm({ ...clinicalForm, facial_injuries: !clinicalForm.facial_injuries })} />
                                </FieldGroup>
                                <FieldGroup label="Thumb / Finger Sucking" className="flex items-center justify-between space-y-0 h-11">
                                    <select
                                        value={clinicalForm.thumb_sucking || 'No'}
                                        onChange={e => setClinicalForm({ ...clinicalForm, thumb_sucking: e.target.value })}
                                        className="h-10 rounded-xl bg-white border border-slate-100 font-bold text-[10px] uppercase px-3"
                                    >
                                        <option value="No">No</option>
                                        <option value="Yes">Yes</option>
                                        <option value="Past">Past Habit</option>
                                    </select>
                                </FieldGroup>
                                <FieldGroup label="Dental Hygiene" className="flex items-center justify-between space-y-0 h-11">
                                    <div className="flex gap-2">
                                        {['Good', 'Fair', 'Poor'].map(level => (
                                            <ToggleTag
                                                key={level}
                                                label={level}
                                                active={clinicalForm.dental_hygiene === level}
                                                onClick={() => setClinicalForm({ ...clinicalForm, dental_hygiene: level })}
                                                activeClass="bg-indigo-600 text-white border-indigo-600"
                                            />
                                        ))}
                                    </div>
                                </FieldGroup>
                                <FieldGroup label="Cavities Risk" className="flex items-center justify-between space-y-0 h-11">
                                    <div className="flex gap-2">
                                        {['Low', 'Moderate', 'High'].map(level => (
                                            <ToggleTag
                                                key={level}
                                                label={level}
                                                active={clinicalForm.cavities === level}
                                                onClick={() => setClinicalForm({ ...clinicalForm, cavities: level })}
                                                activeClass="bg-indigo-600 text-white border-indigo-600"
                                            />
                                        ))}
                                    </div>
                                </FieldGroup>
                                <FieldGroup label="Patient Attitude" className="flex items-center justify-between space-y-0 h-11">
                                    <select
                                        value={clinicalForm.attitude_towards_treatment || ''}
                                        onChange={e => setClinicalForm({ ...clinicalForm, attitude_towards_treatment: e.target.value })}
                                        className="h-10 rounded-xl bg-white border border-slate-100 font-bold text-[10px] uppercase px-3"
                                    >
                                        <option value="">Select...</option>
                                        <option value="Cooperative">Cooperative</option>
                                        <option value="Apprehensive">Apprehensive</option>
                                        <option value="Resistant">Resistant</option>
                                    </select>
                                </FieldGroup>
                                <FieldGroup label="Occlusion Problems" className="col-span-full">
                                    <div className="flex gap-2">
                                        {[
                                            { key: 'occlusion_overbite', label: 'Overbite' },
                                            { key: 'occlusion_overjet', label: 'Overjet' },
                                            { key: 'occlusion_crossbite', label: 'Crossbite' },
                                        ].map(occ => (
                                            <ToggleTag
                                                key={occ.key}
                                                label={occ.label}
                                                active={!!clinicalForm[occ.key]}
                                                onClick={() => setClinicalForm({ ...clinicalForm, [occ.key]: !clinicalForm[occ.key] })}
                                                activeClass="bg-amber-100 text-amber-700 border-amber-200"
                                            />
                                        ))}
                                    </div>
                                </FieldGroup>
                                <FieldGroup label="Speech Problem">
                                    <Input value={clinicalForm.speech_problem || ''} onChange={e => setClinicalForm({ ...clinicalForm, speech_problem: e.target.value })} className="h-11 rounded-xl bg-white font-bold" />
                                </FieldGroup>
                                <FieldGroup label="Tongue Size">
                                    <select value={clinicalForm.tongue_size || ''} onChange={e => setClinicalForm({ ...clinicalForm, tongue_size: e.target.value })} className="h-11 rounded-xl bg-white border border-slate-100 font-bold text-xs px-3">
                                        <option value="Small">Small</option>
                                        <option value="Normal">Normal</option>
                                        <option value="Large">Large</option>
                                    </select>
                                </FieldGroup>
                                <FieldGroup label="Orthodontist Consulted">
                                    <Input value={clinicalForm.orthodontist_consulted || ''} onChange={e => setClinicalForm({ ...clinicalForm, orthodontist_consulted: e.target.value })} className="h-11 rounded-xl bg-white font-bold" />
                                </FieldGroup>
                                <FieldGroup label="TMJ Observations">
                                    <Input value={clinicalForm.tmj_observations || ''} onChange={e => setClinicalForm({ ...clinicalForm, tmj_observations: e.target.value })} className="h-11 rounded-xl bg-white font-bold" />
                                </FieldGroup>
                            </div>
                        </section>
                    </div>
                </ScrollArea>

                <div className="p-8 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-4 shrink-0">
                    <Button
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        className="h-12 px-8 rounded-xl font-black uppercase text-[10px] tracking-widest text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={updatePatientMutation.isPending || updateClinicalMutation.isPending}
                        className="h-12 px-10 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white shadow-xl shadow-blue-200 font-black uppercase text-[10px] tracking-widest flex items-center gap-3"
                    >
                        {(updatePatientMutation.isPending || updateClinicalMutation.isPending) ? (
                            <Activity className="animate-spin" size={18} />
                        ) : (
                            <Save size={18} />
                        )}
                        Save Personal Info
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
