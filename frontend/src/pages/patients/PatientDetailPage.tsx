import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus, Calendar, FileText, Shield, ShieldCheck, ChevronRight, User,
    CheckCircle2, Check, Save, Loader2, Phone, MapPin, Clock,
    MonitorPlay, Baby, Printer, Edit2, X, Folder, Trash2, DollarSign, Search, Pill,
    ClipboardCheck, Activity, Wallet, Image, MessageCircle, Info, AlertCircle, Eye,
    Receipt, ListTodo, History, Stethoscope, Send, Heart, AlertTriangle, Zap, XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    Tabs, TabsContent, TabsList, TabsTrigger
} from "@/components/ui/tabs";
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import {
    Accordion, AccordionContent, AccordionItem, AccordionTrigger
} from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import api from '@/api/axios';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { FDIChart } from '@/components/dental/FDIChart';
import { MedicalRecordDialog } from '@/components/dental/MedicalRecordDialog';
import AddProcedureDialog from '@/components/dental/AddProcedureDialog';
import { AddConditionDialog } from '@/components/dental/AddConditionDialog';
import { AddPaymentDialog } from '@/components/finances/AddPaymentDialog';
import { AddAppointmentDialog } from '@/components/appointments/AddAppointmentDialog';
import { PDFDownloadLink, pdf } from '@react-pdf/renderer';
import InsurancePDF from '@/components/dental/InsurancePDF';
import { numberToWords } from '@/lib/numberToWords';

const formatCurrency = (val: any) => {
    const num = parseFloat(val || 0);
    return `${num.toLocaleString('en-KE', { minimumFractionDigits: 0 })} Ksh`;
};

const PatientDetailPage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [medicalDialogOpen, setMedicalDialogOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('procedures');
    const [procedureTab, setProcedureTab] = useState<'initial' | 'current' | 'plan'>('plan');
    const [isEditingNotes, setIsEditingNotes] = useState(false);
    const [tempNotes, setTempNotes] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [lastSaved, setLastSaved] = useState<Date | null>(null);
    const [addPaymentOpen, setAddPaymentOpen] = useState(false);
    const [addProcedureOpen, setAddProcedureOpen] = useState(false);
    const [addConditionOpen, setAddConditionOpen] = useState(false);
    const [editingCondition, setEditingCondition] = useState<any>(null);
    const [selectedTeeth, setSelectedTeeth] = useState<number[]>([]);
    const [addImageOpen, setAddImageOpen] = useState(false);
    const [imageForm, setImageForm] = useState({ title: '', document_type: 'X-Ray', date_taken: format(new Date(), 'yyyy-MM-dd'), description: '' });
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const [addAppointmentOpen, setAddAppointmentOpen] = useState(false);
    const [releaseDialogOpen, setReleaseDialogOpen] = useState(false);
    const [newPrescriptionOpen, setNewPrescriptionOpen] = useState(false);
    const [rxDate, setRxDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [medSearch, setMedSearch] = useState('');
    const [selectedMed, setSelectedMed] = useState<any>(null);
    const [medDosage, setMedDosage] = useState('');
    const [medDuration, setMedDuration] = useState('');
    const [medInstructions, setMedInstructions] = useState('');
    const [rxItems, setRxItems] = useState<any[]>([]);
    const [showMedDropdown, setShowMedDropdown] = useState(false);
    const [showInstructionHints, setShowInstructionHints] = useState(false);
    const medSearchRef = useRef<HTMLDivElement>(null);
    const instructionRef = useRef<HTMLDivElement>(null);

    // --- Data Fetching -----------------------------------------------------------

    const { data: patient, isLoading: patientLoading, error: patientError } = useQuery({
        queryKey: ['patient', id],
        queryFn: () => api.get(`/patients/${id}/`).then(res => res.data),
        enabled: !!id
    });

    const { data: clinicalRecord, isLoading: clinicalLoading } = useQuery({
        queryKey: ['clinical-record', id],
        queryFn: () => api.get('/patients/clinical-records/', { params: { patient: id } }).then(res => {
            const results = Array.isArray(res.data) ? res.data : (res.data.results || []);
            return results[0] || {};
        }),
        enabled: !!patient
    });

    const { data: dentalCharts } = useQuery({
        queryKey: ['dental-charts', id],
        queryFn: () => api.get(`/treatments/charts/patient/${id}/`).then(res => res.data),
        enabled: !!id
    });

    const { data: treatmentPlans } = useQuery({
        queryKey: ['treatment-plans', id],
        queryFn: () => api.get('/treatments/plans/', { params: { patient: id } }).then(res => res.data),
        enabled: !!id
    });

    const { data: clinicSettings } = useQuery({
        queryKey: ['clinic-settings'],
        queryFn: () => api.get('core/clinic-settings/current/').then(res => res.data)
    });

    const { data: invoices } = useQuery({
        queryKey: ['patient-invoices', id],
        queryFn: () => api.get('/finances/invoices/', { params: { patient: id } }).then(res => {
            const data = res.data;
            return Array.isArray(data) ? data : (data.results || []);
        }),
        enabled: !!id
    });

    const { data: appointments } = useQuery({
        queryKey: ['patient-appointments', id],
        queryFn: () => api.get('/appointments/', { params: { patient: id } }).then(res => {
            const data = res.data;
            return Array.isArray(data) ? data : (data.results || []);
        }),
        enabled: !!id
    });

    const { data: payments } = useQuery({
        queryKey: ['patient-payments', id],
        queryFn: () => api.get('/finances/payments/', { params: { patient: id } }).then(res => {
            const data = res.data;
            return Array.isArray(data) ? data : (data.results || []);
        }),
        enabled: !!id
    });

    const { data: documents } = useQuery({
        queryKey: ['patient-documents', id],
        queryFn: () => api.get('/patients/documents/', { params: { patient: id } }).then(res => {
            const data = res.data;
            return Array.isArray(data) ? data : (data.results || []);
        }),
        enabled: !!id
    });

    const { data: prescriptions } = useQuery({
        queryKey: ['patient-prescriptions', id],
        queryFn: () => api.get('/treatments/prescriptions/', { params: { patient: id } }).then(res => {
            const data = res.data;
            return Array.isArray(data) ? data : (data.results || []);
        }),
        enabled: !!id
    });

    // Active waiting room entry for this patient (if in clinic)
    const { data: waitingRoomData, refetch: refetchWaitingRoom } = useQuery({
        queryKey: ['waiting-room-patient', id],
        queryFn: () => api.get('/appointments/waiting-room/', { params: { search: `${patient?.first_name} ${patient?.last_name}` } }).then(res => {
            const entries = Array.isArray(res.data) ? res.data : (res.data.results || []);
            return entries.find((e: any) => String(e.patient) === String(id) && e.status !== 'COMPLETED') || null;
        }),
        enabled: !!patient
    });

    const { data: medications } = useQuery({
        queryKey: ['medications'],
        queryFn: () => api.get('/treatments/medications/').then(res => {
            const data = res.data;
            return Array.isArray(data) ? data : (data.results || []);
        })
    });

    // --- Derived Data -----------------------------------------------------------

    const financialSummary = useMemo(() => {
        const invs = Array.isArray(invoices) ? invoices : (invoices?.results || []);
        const appts = Array.isArray(appointments) ? appointments : (appointments?.results || []);

        let total = 0;
        let received = 0;

        invs.forEach((inv: any) => {
            total += parseFloat(inv.grand_total || 0);
            inv.payments?.forEach((p: any) => {
                received += parseFloat(p.amount || 0);
            });
        });

        // Find last consult date from appointments
        let lastConsultDate = 'N/A';
        if (appts.length > 0) {
            const sortedAppts = [...appts].sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());
            if (sortedAppts[0]?.start_time) {
                lastConsultDate = format(new Date(sortedAppts[0].start_time), 'dd/MM/yyyy');
            }
        }

        return {
            total,
            received,
            remaining: total - received,
            createdDate: patient?.created ? format(new Date(patient.created), 'dd/MM/yyyy') : (patient?.created_at ? format(new Date(patient.created_at), 'dd/MM/yyyy') : 'N/A'),
            countInvoices: invs.length,
            lastConsult: lastConsultDate
        };
    }, [invoices, patient, appointments]);

    const appointmentCount = useMemo(() => {
        const appts = Array.isArray(appointments) ? appointments : (appointments?.results || []);
        return appts.length;
    }, [appointments]);

    const patientAge = useMemo(() => {
        if (!patient?.date_of_birth) return 'N/A';
        const birth = new Date(patient.date_of_birth);
        const now = new Date();
        let age = now.getFullYear() - birth.getFullYear();
        const m = now.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
        return `${age} yrs`;
    }, [patient?.date_of_birth]);

    const { allPlanItems, totalPlannedCost } = useMemo(() => {
        const plans = Array.isArray(treatmentPlans) ? treatmentPlans : (treatmentPlans?.results || []);
        const flattened = plans.flatMap((plan: any) =>
            (plan.items || []).map((item: any) => ({
                ...item,
                plan_created: plan.created,
                plan_title: plan.title,
                plan_id: plan.id
            }))
        );

        // Sort by ID or creation date if available
        const sorted = flattened.sort((a: any, b: any) => b.id - a.id);
        const total = sorted.reduce((sum: number, item: any) => sum + parseFloat(item.cost || 0), 0);

        return { allPlanItems: sorted, totalPlannedCost: total };
    }, [treatmentPlans]);

    const activePlan = useMemo(() => {
        const results = Array.isArray(treatmentPlans) ? treatmentPlans : (treatmentPlans?.results || []);
        return results[0] || null;
    }, [treatmentPlans]);

    const doPrintInvoice = useCallback((inv: any) => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        const dateStr = inv.created ? format(new Date(inv.created), 'dd/MM/yyyy') : format(new Date(), 'dd/MM/yyyy');
        const patientName = `${patient?.first_name} ${patient?.last_name}` || inv.patient_name || 'Walking Patient';
        const patientNo = `P-${String(patient?.id || inv.patient || '').padStart(5, '0')}`;
        const patientTel = patient?.phone || inv.patient_phone || '—';

        const clinicTitle = clinicSettings?.name || 'KENYA DENTAL CLINIC';
        const clinicLogo = clinicSettings?.logo;
        const clinicAddress = clinicSettings?.address || 'P.O.BOX 360 - 40600 - SIAYA';
        const clinicPhone = clinicSettings?.phone || '(+254) 710254109';
        const clinicEmail = clinicSettings?.email || 'kenyadentalclinic@gmail.com';

        const paidAmt = inv.payments?.reduce((s: number, p: any) => s + parseFloat(p.amount), 0) || 0;
        const grandTotal = parseFloat(inv.grand_total || inv.total_amount || 0);
        const subTotal = parseFloat(inv.total_amount || 0);

        const isKRAFinalized = inv.kra_status === 'SYNCED' || !!inv.kra_cu_number;
        const finalInvoicedAmount = isKRAFinalized ? grandTotal : subTotal;
        const finalLabel = isKRAFinalized ? 'Total Incl. Tax' : 'Procedure Charges';

        const itemsRows = (inv.items || []).map((item: any) => `
            <tr style="border-bottom: 1.5px solid #F1F5F9;">
                <td style="padding: 12px 15px; font-size: 11px; color: #475569;">${dateStr}</td>
                <td style="padding: 12px 15px; font-size: 11px; font-weight: 800; color: #1e293b;">${item.tooth_number || '—'}</td>
                <td style="padding: 12px 15px; font-size: 10px; font-weight: 800; color: #00A8E8; background: #F0F9FF; border-radius: 4px;">${item.procedure_code || item.procedure_code_orig || '—'}</td>
                <td style="padding: 12px 15px;">
                    <div style="display: flex; align-items: start; flex-direction: column; gap: 4px;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="width: 8px; height: 8px; border-radius: 50%; background: #00A8E8"></span>
                            <span style="font-size: 11px; font-weight: 800; color: #0A1B39; text-transform: uppercase;">${item.description || item.procedure_name || 'Treatment Item'}</span>
                        </div>
                        ${item.diagnosis ? `<span style="font-size: 9px; font-weight: 500; color: #64748B; margin-left: 16px;">Diagnosis: ${item.diagnosis}</span>` : ''}
                    </div>
                </td>
                <td style="padding: 12px 15px; font-size: 11px; font-weight: 800; color: #0A1B39;">${item.procedure_code || item.procedure_code_orig || '—'}</td>
                <td style="padding: 12px 15px; text-align: right; font-size: 12px; font-weight: 900; color: #0A1B39;">${parseFloat(item.subtotal || item.unit_price || item.cost || 0).toLocaleString()}</td>
            </tr>
        `).join('');

        printWindow.document.write(`
            <html>
                <head>
                    <title>Invoice - ${inv.invoice_number}</title>
                    <style>
                        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
                        * { box-sizing: border-box; -webkit-print-color-adjust: exact; }
                        body { font-family: 'Inter', sans-serif; color: #0A1B39; margin: 0; padding: 0; background: white; }
                        .page { padding: 40px; min-height: 100vh; position: relative; }
                        .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 40px; }
                        .clinic-info { text-align: center; flex: 1; }
                        .clinic-name { font-size: 28px; font-weight: 900; color: #3078BE; margin-bottom: 20px; }
                        .inv-badge { background: #3078BE; color: white; padding: 8px 30px; border-radius: 10px; font-weight: 800; font-size: 16px; text-transform: uppercase; letter-spacing: 2px; display: inline-block; margin-bottom: 15px; }
                        .paid-badge { background: #D1FAE5; color: #059669; padding: 6px 20px; border-radius: 20px; font-weight: 900; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; display: inline-block; margin-top: 10px; }
                        .patient-bar { background: #F8FAFC; border-left: 5px solid #3078BE; padding: 15px 25px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
                        .table-container { border-radius: 15px; overflow: hidden; border: 1.5px solid #F1F5F9; margin-bottom: 30px; }
                        table { width: 100%; border-collapse: collapse; }
                        th { background: #3078BE; color: white; text-align: left; padding: 15px; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; }
                        .totals-container { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; margin-bottom: 40px; }
                        .total-box { display: flex; width: 320px; border-radius: 12px; overflow: hidden; border: 1.5px solid #F1F5F9; }
                        .total-label { background: #3078BE; color: white; padding: 12px 20px; font-size: 11px; font-weight: 800; flex: 1; }
                        .total-value { background: white; padding: 12px 20px; font-size: 14px; font-weight: 900; text-align: right; min-width: 140px; }
                        .words-box { background: #FFFBEB; border-left: 4px solid #F59E0B; padding: 15px 25px; border-radius: 12px; margin-bottom: 60px; max-width: 60%; }
                        .signature-area { margin-left: auto; text-align: right; padding-right: 20px; margin-bottom: 80px; }
                        .sig-line { border-bottom: 1.5px dashed #CBD5E1; width: 240px; margin-top: 50px; margin-left: auto; position: relative; }
                        .footer { position: fixed; bottom: 0; left: 0; right: 0; background: #3078BE; color: white; padding: 20px; text-align: center; }
                        .footer-text { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin: 3px 0; }
                    </style>
                </head>
                <body onload="window.print(); window.close();">
                    <div class="page">
                        <div class="header">
                            <div style="width: 150px">
                                ${clinicLogo ? `<img src="${clinicLogo}" style="width: 120px; height: auto;">` : ''}
                            </div>
                            <div class="clinic-info">
                                <h1 class="clinic-name">${clinicTitle}</h1>
                                <div style="font-size: 11px; font-weight: 700; color: #64748B; margin-top: -15px; margin-bottom: 15px; display: flex; justify-content: center; gap: 15px;">
                                    ${clinicSettings?.kra_pin ? `<span>PIN: <b>${clinicSettings.kra_pin}</b></span>` : ''}
                                    ${clinicSettings?.vat_number ? `<span>VAT: <b>${clinicSettings.vat_number}</b></span>` : ''}
                                </div>
                                <div class="inv-badge">Invoice</div>
                                <div style="font-size: 18px; font-weight: 900; color: #3078BE; margin-bottom: 5px;">${inv.invoice_number}</div>
                                <div style="font-size: 11px; font-weight: 700; color: #64748B;">Date: ${dateStr}</div>
                                <div class="paid-badge">PAID</div>
                            </div>
                            <div style="width: 150px"></div>
                        </div>

                        <div class="patient-bar">
                            <div style="display: flex; align-items: center; gap: 20px;">
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <span style="font-size: 10px; font-weight: 900; color: #94A3B8; text-transform: uppercase;">Patient:</span>
                                    <span style="font-size: 16px; font-weight: 900; color: #0A1B39;">${patientName}</span>
                                </div>
                            </div>
                            <div style="display: flex; gap: 30px;">
                                <div style="text-align: right;">
                                    <p style="margin: 0; font-size: 9px; font-weight: 800; color: #94A3B8;">No:</p>
                                    <p style="margin: 0; font-size: 11px; font-weight: 800; color: #0A1B39;">${patientNo}</p>
                                </div>
                                <div style="text-align: right;">
                                    <p style="margin: 0; font-size: 9px; font-weight: 800; color: #94A3B8;">Tel:</p>
                                    <p style="margin: 0; font-size: 11px; font-weight: 800; color: #0A1B39;">${patientTel}</p>
                                </div>
                            </div>
                        </div>

                        <div class="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Tooth or Teeth</th>
                                        <th>Code</th>
                                        <th>Description</th>
                                        <th>Coding</th>
                                        <th style="text-align: right;">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${itemsRows}
                                </tbody>
                            </table>
                        </div>

                        <div class="totals-container">
                            <div class="total-box">
                                <div class="total-label">${finalLabel}</div>
                                <div class="total-value">${finalInvoicedAmount.toLocaleString()} Ksh</div>
                            </div>
                            <div class="total-box" style="border-color: #D1FAE5;">
                                <div class="total-label" style="background: #D1FAE5; color: #059669;">Amount Paid</div>
                                <div class="total-value" style="color: #059669;">${paidAmt.toLocaleString()} Ksh</div>
                            </div>
                        </div>

                        <div class="words-box">
                            <p style="margin: 0 0 8px 0; font-size: 9px; font-weight: 900; color: #D97706; text-transform: uppercase; letter-spacing: 1px;">Invoice Total Amount:</p>
                            <p style="margin: 0; font-size: 13px; font-weight: 800; color: #92400E; font-style: italic;">${numberToWords(finalInvoicedAmount)} Only</p>
                        </div>

                        <div class="signature-area">
                            <p style="margin: 0; font-size: 11px; font-weight: 800; color: #64748B;">${clinicSettings?.city || clinicSettings?.address?.split(',')[0] || 'Nairobi'}, ${dateStr}</p>
                            <div class="sig-line"></div>
                            <p style="margin: 8px 0 0 0; font-size: 9px; font-weight: 900; color: #94A3B8; text-transform: uppercase;">Stamp and signature</p>
                        </div>

                        <div class="footer">
                            <p class="footer-text">${clinicAddress}</p>
                            <p class="footer-text">Tel: ${clinicPhone} | Email: ${clinicEmail}</p>
                        </div>
                    </div>
                </body>
            </html>
        `);
        printWindow.document.close();
    }, [patient, clinicSettings]);

    const deleteChartItemMutation = useMutation({
        mutationFn: (itemId: number) => api.delete(`/treatments/charts/${itemId}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['dental-charts', id] });
            toast.success("Condition removed from chart");
        },
        onError: () => {
            toast.error("Failed to remove condition");
        }
    });

    const deletePlanItemMutation = useMutation({
        mutationFn: (itemId: number) => api.delete(`/treatments/plan-items/${itemId}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['treatment-plans', id] });
            toast.success("Procedure removed from plan");
        },
        onError: () => {
            toast.error("Failed to remove procedure");
        }
    });

    const completePlanItemMutation = useMutation({
        mutationFn: ({ itemId, done }: { itemId: number; done: boolean }) =>
            api.patch(`/treatments/plan-items/${itemId}/`, {
                status: done ? 'Completed' : 'Pending',
                completed_date: done ? format(new Date(), 'yyyy-MM-dd') : null
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['treatment-plans', id] });
            toast.success("Procedure status updated");
        },
        onError: () => toast.error("Failed to update procedure status")
    });

    const releasePatientMutation = useMutation({
        mutationFn: (entryId: number) =>
            api.patch(`/appointments/waiting-room/${entryId}/`, { status: 'COMPLETED' }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['waiting-room-patient', id] });
            queryClient.invalidateQueries({ queryKey: ['patient-appointments', id] });
            queryClient.invalidateQueries({ queryKey: ['treatment-plans', id] });
            setReleaseDialogOpen(false);
            toast.success(`${patient?.first_name} has been released from consultation ✓`);
        },
        onError: () => toast.error("Failed to release patient")
    });

    const [editingPlanItem, setEditingPlanItem] = useState<any>(null);

    const [smsMessage, setSmsMessage] = useState('');
    const [formState, setFormState] = useState<any>({});
    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

    const handleDownloadPDF = async () => {
        setIsGeneratingPDF(true);
        try {
            const blob = await pdf(
                <InsurancePDF
                    patient={patient}
                    clinicSettings={clinicSettings}
                    allPlanItems={allPlanItems}
                    financialSummary={financialSummary}
                    totalPlannedCost={totalPlannedCost}
                />
            ).toBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `Insurance_Care_Sheet_${patient?.last_name || 'Patient'}_${format(new Date(), 'ddMMyy')}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            toast.success('PDF generated successfully');
        } catch (error) {
            console.error('PDF generation error:', error);
            toast.error('Failed to generate PDF');
        } finally {
            setIsGeneratingPDF(false);
        }
    };

    // --- Mutations --------------------------------------------------------------

    const uploadImageMutation = useMutation({
        mutationFn: (formData: FormData) => api.post('/patients/documents/', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-documents', id] });
            toast.success('Image uploaded successfully');
            setAddImageOpen(false);
            setImageFile(null);
            setImageForm({ title: '', document_type: 'X-Ray', date_taken: format(new Date(), 'yyyy-MM-dd'), description: '' });
        },
        onError: () => toast.error('Failed to upload image')
    });

    const deleteDocumentMutation = useMutation({
        mutationFn: (docId: number) => api.delete(`/patients/documents/${docId}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-documents', id] });
            toast.success('Image removed');
        },
        onError: () => toast.error('Failed to remove image')
    });

    const createPrescriptionMutation = useMutation({
        mutationFn: async (data: { date: string; items: any[] }) => {
            const res = await api.post('/treatments/prescriptions/', { patient: id, date: data.date });
            const rxId = res.data.id;
            for (const item of data.items) {
                await api.post(`/treatments/prescriptions/${rxId}/add-item/`, {
                    medication: item.medication_id,
                    dosage: item.dosage,
                    duration: item.duration,
                    instructions: item.instructions
                });
            }
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-prescriptions', id] });
            toast.success('Prescription saved successfully');
            setNewPrescriptionOpen(false);
            setRxItems([]);
            setRxDate(format(new Date(), 'yyyy-MM-dd'));
            setSelectedMed(null);
            setMedSearch('');
        },
        onError: () => toast.error('Failed to save prescription')
    });

    const deletePrescriptionMutation = useMutation({
        mutationFn: (rxId: number) => api.delete(`/treatments/prescriptions/${rxId}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-prescriptions', id] });
            toast.success('Prescription removed');
        },
        onError: () => toast.error('Failed to remove prescription')
    });


    const handleImageUpload = () => {
        if (!imageFile) { toast.error('Please select an image file'); return; }
        if (!imageForm.title) { toast.error('Please enter a title'); return; }
        const formData = new FormData();
        formData.append('patient', id!);
        formData.append('title', imageForm.title);
        formData.append('document_type', imageForm.document_type);
        formData.append('date_taken', imageForm.date_taken);
        formData.append('description', imageForm.description);
        formData.append('file', imageFile);
        uploadImageMutation.mutate(formData);
    };


    const updateClinicalMutation = useMutation({
        mutationFn: (data: any) => {
            setIsSaving(true);

            // Clean data to remove non-updatable/read-only fields
            const cleanData = { ...data };
            delete cleanData.id;
            delete cleanData.patient;
            delete cleanData.created;
            delete cleanData.modified;

            // Handle date fields - convert empty string to null
            if (cleanData.expected_delivery_date === "") {
                cleanData.expected_delivery_date = null;
            }

            // Always use the patient ID for the endpoint as the backend handles lookup/creation
            return api.patch(`/patients/clinical-records/${id}/`, cleanData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['clinical-record', id] });
            setLastSaved(new Date());
            setTimeout(() => setIsSaving(false), 800);
            toast.success("Clinical record updated successfully");
        },
        onError: (err: any) => {
            console.error("Sync error:", err.response?.data || err.message);
            toast.error("Failed to sync change to EHR");
            setIsSaving(false);
        }
    });

    const handleFieldChange = (field: string, value: any) => {
        setFormState((prev: any) => ({ ...prev, [field]: value }));
    };

    const handleToothClick = (toothId: number) => {
        setSelectedTeeth([toothId]);
        if (procedureTab === 'initial') {
            setAddConditionOpen(true);
        } else {
            setAddProcedureOpen(true);
        }
    };

    useEffect(() => {
        if (clinicalRecord && Object.keys(clinicalRecord).length > 0) {
            setFormState(clinicalRecord);
        }
    }, [clinicalRecord]);

    const hasUnsavedChanges = useMemo(() => {
        if (!clinicalRecord || !formState) return false;

        const metadataFields = ['patient', 'created', 'modified', 'id'];
        const fieldsToCompare = Object.keys(formState).filter(k => !metadataFields.includes(k));

        for (const field of fieldsToCompare) {
            if (formState[field] !== clinicalRecord[field]) {
                const val1 = formState[field] || '';
                const val2 = clinicalRecord[field] || '';
                if (val1 === val2) continue;
                return true;
            }
        }
        return false;
    }, [formState, clinicalRecord]);

    const doPrintInsurance = useCallback(() => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        const dateStr = format(new Date(), 'dd/MM/yyyy');
        const patientNo = `P-${String(patient?.id || '').padStart(5, '0')}`;
        const patientName = `${patient?.last_name || ''} ${patient?.first_name || ''}`;
        const patientDOB = patient?.date_of_birth ? format(new Date(patient.date_of_birth), 'dd/MM/yyyy') : '—';
        const patientID = patient?.id_number || '—';
        const patientAddress = patient?.residence || '—';

        const clinicTitle = clinicSettings?.name || 'KENYA DENTAL CLINIC';
        const clinicLogo = clinicSettings?.logo;
        const clinicAddress = clinicSettings?.address || 'P.O.BOX 360 - 40600 - SIAYA';
        const clinicPhone = clinicSettings?.phone || '(+254) 710254109';

        const procedureRows = allPlanItems.map((item: any) => `
            <tr style="border-bottom: 2px solid #0A1D37;">
                <td style="padding: 10px; text-align: center; border-right: 2px solid #0A1D37;">${item.created || item.plan_created ? format(new Date(item.created || item.plan_created), 'dd/MM/yyyy') : '—'}</td>
                <td style="padding: 10px; text-align: center; border-right: 2px solid #0A1D37;">${item.tooth_number || '—'}</td>
                <td style="padding: 10px; text-align: center; border-right: 2px solid #0A1D37;">${item.procedure_code || '—'}</td>
                <td style="padding: 10px; border-right: 2px solid #0A1D37;">${item.procedure_name}</td>
                <td style="padding: 10px; border-right: 2px solid #0A1D37;"></td>
                <td style="padding: 10px; text-align: right;">${(item.cost || 0).toLocaleString()}</td>
            </tr>
        `).join('');

        const remaining = Math.max(0, 8 - allPlanItems.length);
        const emptyRows = Array(remaining).fill(`
            <tr style="border-bottom: 2px solid #0A1D37; height: 35px;">
                <td style="border-right: 2px solid #0A1D37;"></td>
                <td style="border-right: 2px solid #0A1D37;"></td>
                <td style="border-right: 2px solid #0A1D37;"></td>
                <td style="border-right: 2px solid #0A1D37;"></td>
                <td style="border-right: 2px solid #0A1D37;"></td>
                <td></td>
            </tr>
        `).join('');

        printWindow.document.write(`
            <html>
                <head>
                    <title>Insurance Care Sheet - ${patientName}</title>
                    <style>
                        * { box-sizing: border-box; font-family: 'Inter', system-ui, sans-serif; }
                        body { padding: 40px; color: #0A1D37; }
                        .doc-container { border: 3px solid #0A1D37; width: 100%; max-width: 900px; margin: 0 auto; }
                        .header-row { border-bottom: 3px solid #0A1D37; display: flex; }
                        .logo-box { width: 25%; border-right: 3px solid #0A1D37; padding: 20px; display: flex; justify-content: center; align-items: center; }
                        .title-box { width: 50%; border-right: 3px solid #0A1D37; padding: 20px; text-align: center; }
                        .id-box { width: 25%; background: #f8fafc; padding: 20px; display: flex; flex-direction: column; justify-content: center; align-items: center; }
                        .section-head { background: #0A1D37; color: white; padding: 8px 15px; font-size: 11px; font-weight: 900; letter-spacing: 1px; }
                        .info-grid { display: flex; border-bottom: 3px solid #0A1D37; }
                        .info-col { width: 50%; padding: 15px; }
                        .field { display: flex; margin-bottom: 12px; font-size: 12px; }
                        .label { font-size: 10px; font-weight: 800; color: #94a3b8; text-transform: uppercase; margin-right: 10px; min-width: 140px; }
                        .value { border-bottom: 1px solid #e2e8f0; flex: 1; font-weight: 800; padding-bottom: 2px; }
                        table { width: 100%; border-collapse: collapse; border-bottom: 3px solid #0A1D37; }
                        th { background: #f8fafc; font-size: 10px; font-weight: 900; text-transform: uppercase; padding: 12px; border-bottom: 2px solid #0A1D37; border-right: 2px solid #0A1D37; }
                        td { font-size: 11px; font-weight: 700; height: 35px; }
                        .footer-grid { display: flex; border-bottom: 3px solid #0A1D37; }
                        .chart-box { width: 66.6%; border-right: 3px solid #0A1D37; padding: 20px; }
                        .total-box { width: 33.3%; padding: 20px; }
                        .sig-grid { display: flex; }
                        .sig-col { width: 50%; padding: 25px; border-right: 3px solid #0A1D37; }
                        .sig-col:last-child { border-right: none; }
                        @media print {
                            body { padding: 0; }
                            .print-btn { display: none; }
                        }
                    </style>
                </head>
                <body onload="window.print()">
                    <div class="doc-container">
                        <div class="header-row">
                            <div class="logo-box">
                                ${clinicLogo ? `<img src="${clinicLogo}" style="height: 70px;">` : '<span style="font-size: 40px">??</span>'}
                            </div>
                            <div class="title-box">
                                <h1 style="margin: 0; font-size: 24px;">${clinicTitle}</h1>
                                <p style="margin: 5px 0; font-weight: 800; color: #64748b;">Health Coverage Sheet</p>
                                <p style="margin: 0; font-size: 10px; text-transform: uppercase; letter-spacing: 2px; color: #cbd5e1;">Republic of Kenya</p>
                            </div>
                            <div class="id-box">
                                <span style="font-size: 9px; font-weight: 900; color: #94a3b8; margin-bottom: 5px;">PATIENT NO.</span>
                                <div style="border: 2px solid #0A1D37; padding: 5px 20px; font-weight: 900;">${patientNo}</div>
                            </div>
                        </div>

                        <div class="section-head">I. PATIENT IDENTIFICATION</div>
                        <div class="info-grid">
                            <div class="info-col" style="border-right: 3px solid #0A1D37">
                                <div class="field"><span class="label">Name :</span><span class="value">${patientName}</span></div>
                                <div class="field"><span class="label">Date of Birth :</span><span class="value">${patientDOB}</span></div>
                                <div class="field"><span class="label">Address :</span><span class="value">${patientAddress}</span></div>
                            </div>
                            <div class="info-col">
                                <div class="field"><span class="label">ID Card :</span><span class="value">${patientID}</span></div>
                                <div class="field" style="margin-top: 15px;"><span class="label">Insurance :</span><span class="value">${patient?.insurance_name || '—'}</span></div>
                                <div class="field"><span class="label">Member # :</span><span class="value">${patient?.insurance_number || '—'}</span></div>
                            </div>
                        </div>

                        <div class="section-head">II. PRACTITIONER IDENTIFICATION</div>
                        <div class="info-grid">
                            <div class="info-col" style="border-right: 3px solid #0A1D37">
                                <div class="field"><span class="label">Clinic Name :</span><span class="value">${clinicTitle}</span></div>
                                <div class="field"><span class="label">Clinic Address :</span><span class="value">${clinicAddress}</span></div>
                            </div>
                            <div class="info-col">
                                <div class="field"><span class="label">Specialty :</span><span class="value">Dental Surgeon</span></div>
                                <div class="field"><span class="label">Phone :</span><span class="value">${clinicPhone}</span></div>
                            </div>
                        </div>

                        <div class="section-head">III. PROCEDURES PERFORMED</div>
                        <table>
                            <thead>
                                <tr>
                                    <th style="width: 15%">Date</th>
                                    <th style="width: 10%">Tooth #</th>
                                    <th style="width: 15%">Code</th>
                                    <th>Description</th>
                                    <th style="width: 8%">Rat.</th>
                                    <th style="width: 20%">Amount (Ksh)</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${procedureRows}
                                ${emptyRows}
                            </tbody>
                        </table>

                        <div class="footer-grid">
                            <div class="chart-box" style="width: 65%; border-right: 3px solid #0A1D37; padding: 15px;">
                                <div style="font-size: 8px; font-weight: 900; color: #0A1D37; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px;">DENTAL CHART (darken treated teeth)</div>
                                <div style="display: flex; flex-direction: column; gap: 4px; align-items: center;">
                                    <div style="display: flex; gap: 12px;">
                                        <div style="display: flex; gap: 1px;">
                                            ${[18, 17, 16, 15, 14, 13, 12, 11].map(t => `<div style="width: 16px; height: 16px; border: 1.5px solid #0A1D37; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 900; background: ${allPlanItems.some((i: any) => (i.tooth_number || '').split(',').includes(String(t))) ? '#0A1D37' : 'white'}; color: ${allPlanItems.some((i: any) => (i.tooth_number || '').split(',').includes(String(t))) ? 'white' : '#0A1D37'};">${t}</div>`).join('')}
                                        </div>
                                        <div style="display: flex; gap: 1px;">
                                            ${[21, 22, 23, 24, 25, 26, 27, 28].map(t => `<div style="width: 16px; height: 16px; border: 1.5px solid #0A1D37; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 900; background: ${allPlanItems.some((i: any) => (i.tooth_number || '').split(',').includes(String(t))) ? '#0A1D37' : 'white'}; color: ${allPlanItems.some((i: any) => (i.tooth_number || '').split(',').includes(String(t))) ? 'white' : '#0A1D37'};">${t}</div>`).join('')}
                                        </div>
                                    </div>
                                    <div style="display: flex; gap: 12px;">
                                        <div style="display: flex; gap: 1px;">
                                            ${[48, 47, 46, 45, 44, 43, 42, 41].map(t => `<div style="width: 16px; height: 16px; border: 1.5px solid #0A1D37; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 900; background: ${allPlanItems.some((i: any) => (i.tooth_number || '').split(',').includes(String(t))) ? '#0A1D37' : 'white'}; color: ${allPlanItems.some((i: any) => (i.tooth_number || '').split(',').includes(String(t))) ? 'white' : '#0A1D37'};">${t}</div>`).join('')}
                                        </div>
                                        <div style="display: flex; gap: 1px;">
                                            ${[31, 32, 33, 34, 35, 36, 37, 38].map(t => `<div style="width: 16px; height: 16px; border: 1.5px solid #0A1D37; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 900; background: ${allPlanItems.some((i: any) => (i.tooth_number || '').split(',').includes(String(t))) ? '#0A1D37' : 'white'}; color: ${allPlanItems.some((i: any) => (i.tooth_number || '').split(',').includes(String(t))) ? 'white' : '#0A1D37'};">${t}</div>`).join('')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="total-box" style="width: 35%; padding: 15px;">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 15px;">
                                    <span style="font-size: 11px; font-weight: 900;">Total Fees :</span>
                                    <span style="border-bottom: 2px solid #0A1D37; width: 100px; text-align: right; font-weight: 900;">${totalPlannedCost.toLocaleString()}</span>
                                </div>
                                <div style="display: flex; justify-content: space-between;">
                                    <span style="font-size: 11px; font-weight: 900;">Amount Paid :</span>
                                    <span style="border-bottom: 2px solid #0A1D37; width: 100px; text-align: right; font-weight: 900;">${(financialSummary.received || 0).toLocaleString()}</span>
                                </div>
                            </div>
                        </div>

                        <div class="sig-grid">
                            <div class="sig-col">
                                <div style="font-size: 10px; font-weight: 900; margin-bottom: 10px;">Practitioner Stamp & Signature</div>
                                <div style="font-size: 9px; color: #94a3b8;">Date: ${dateStr}</div>
                                <div style="height: 60px;"></div>
                            </div>
                            <div class="sig-col">
                                <div style="font-size: 10px; font-weight: 900; margin-bottom: 5px;">Patient's Signature</div>
                                <div style="font-size: 9px; color: #94a3b8; line-height: 1.4; margin-bottom: 10px;">
                                    I, the undersigned, certify the accuracy of the information provided on this sheet.
                                </div>
                                <div style="font-size: 9px; color: #94a3b8; margin-top: 15px;">Date: ____/____/_______</div>
                                <div style="border-top: 1px solid #e2e8f0; margin-top: 25px;"></div>
                            </div>
                        </div>
                    </div>
                </body>
            </html>
        `);
        printWindow.document.close();
    }, [patient, clinicSettings, allPlanItems, totalPlannedCost, financialSummary]);

    const doPrintTreatmentPlan = useCallback((item?: any) => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        const itemsToPrint = item ? [item] : allPlanItems;
        const patientName = `${patient?.first_name} ${patient?.last_name}`;
        const patientNo = `P-${String(patient?.id || '').padStart(5, '0')}`;
        const dateStr = format(new Date(), 'dd/MM/yyyy');
        const clinicTitle = clinicSettings?.name || 'KENYA DENTAL CLINIC';
        const clinicLogo = clinicSettings?.logo;

        // FDI Chart Colors (matching FDIChart.tsx)
        const STATUS_COLORS: Record<string, string> = {
            'HEALTHY': '#FFFFFF',
            'CAVITY': '#A18262',
            'CROWN': '#FFD700',
            'IMPLANT': '#94a3b8',
            'COMPOSITE': '#9333ea',
            'EXTRACTION': '#e2e8f0',
            'MILD': '#FFD700',
            'MODERATE': '#FF8C00',
            'SEVERE': '#EF4444',
        };

        const renderLollipopTeeth = (teeth: number[], isUpper: boolean) => teeth.map(t => {
            const chartItems = Array.isArray(dentalCharts) ? dentalCharts : (dentalCharts?.results || []);
            const chartData = chartItems.find((c: any) => String(c.tooth_number) === String(t));

            let status = (chartData?.severity || chartData?.condition || 'HEALTHY').toUpperCase();
            let color = chartData?.color || STATUS_COLORS[status] || '#FFFFFF';
            const isFilled = color !== '#FFFFFF';

            return `
                <div style="display: flex; flex-direction: ${isUpper ? 'column' : 'column-reverse'}; align-items: center; gap: 0;">
                    <div style="width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid #d1d5db; background: ${color}; position: relative; z-index: 2;"></div>
                    <div style="width: 1.5px; height: 18px; background: #fcd34d; position: relative; z-index: 1;"></div>
                    <div style="font-size: 8px; font-weight: 900; color: #1e40af; background: #eff6ff; border: 1px solid #dbeafe; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; border-radius: 3px; margin: 2px 0;">${t}</div>
                </div>
            `;
        }).join('');

        const tableRows = itemsToPrint.map((item: any) => `
            <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 12px 15px; font-size: 11px; color: #475569;">${item.created || item.plan_created ? format(new Date(item.created || item.plan_created), 'dd/MM/yyyy') : '—'}</td>
                <td style="padding: 12px 15px; font-size: 11px; font-weight: 800; color: #1e293b;">${item.tooth_number ? `<b>${item.tooth_number.split(',').length}</b> <span style="color: #94a3b8; font-weight: 400; font-size: 9px;">(${item.tooth_number})</span>` : '—'}</td>
                <td style="padding: 12px 15px; font-size: 10px; font-weight: 600; color: #64748B; text-transform: uppercase;">${item.diagnosis || '—'}</td>
                <td style="padding: 12px 15px;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="width: 8px; height: 8px; border-radius: 50%; background: ${item.color || '#3078BE'}"></span>
                        <span style="font-size: 11px; font-weight: 700; color: #0f172a; text-transform: uppercase;">${item.procedure_name}</span>
                    </div>
                </td>
                <td style="padding: 12px 15px;">
                    <span style="display: inline-block; padding: 3px 8px; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 6px; color: #475569; font-size: 9px; font-weight: 800; letter-spacing: 0.5px;">${item.procedure_code || 'PRC'}</span>
                </td>
                <td style="padding: 12px 15px; text-align: right; font-size: 12px; font-weight: 900; color: #0f172a;">${(item.cost || 0).toLocaleString()}</td>
            </tr>
        `).join('');

        printWindow.document.write(`
            <html>
                <head>
                    <title>Treatment Plan - ${patientName}</title>
                    <style>
                        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
                        * { box-sizing: border-box; -webkit-print-color-adjust: exact; }
                        body { font-family: 'Outfit', sans-serif; color: #0A1D37; margin: 0; padding: 0; background: white; }
                        .page { padding: 30px 40px; }
                        .header { display: flex; flex-direction: column; align-items: center; margin-bottom: 20px; }
                        .header-top { width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
                        .clinic-branding { display: flex; align-items: center; gap: 15px; }
                        .clinic-name { font-size: 24px; font-weight: 700; color: #3078BE; margin: 0; }
                        .plan-badge { background: #3078BE; color: white; padding: 8px 30px; border-radius: 10px; font-weight: 800; font-size: 16px; text-transform: uppercase; letter-spacing: 2px; margin: 10px 0; display: inline-block; box-shadow: 0 4px 12px rgba(48, 120, 190, 0.1); }
                        .patient-info-bar { background: #F8FAFC; border-left: 4px solid #3078BE; padding: 12px 25px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
                        .chart-section { border: 1px solid #E2E8F0; border-radius: 16px; padding: 20px; margin-bottom: 25px; background: white; page-break-inside: avoid; }
                        .chart-title { font-size: 10px; font-weight: 900; color: #3078BE; text-transform: uppercase; letter-spacing: 1.5px; display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 20px; }
                        .table-container { border-radius: 10px; overflow: hidden; border: 1px solid #E2E8F0; }
                        table { width: 100%; border-collapse: collapse; }
                        th { background: #3078BE; color: white; text-align: left; padding: 10px 12px; font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; }
                        td { padding: 8px 12px; }
                        .total-row { background: #3078BE; color: white; }
                        .signature-section { margin-top: 30px; display: flex; flex-direction: column; align-items: flex-end; padding-right: 40px; page-break-inside: avoid; }
                        .sig-line { border-bottom: 1.5px dashed #CBD5E1; width: 220px; margin-top: 40px; position: relative; }
                        .sig-label { font-size: 9px; color: #64748B; font-weight: 600; text-align: center; width: 100%; margin-top: 6px; text-transform: uppercase; }
                        .footer-bar { position: fixed; bottom: 0; left: 0; right: 0; background: #3078BE; color: white; padding: 12px 40px; display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 10px; font-weight: 500; }
                        @media print {
                            body { padding: 0; }
                            .page { padding: 10px 30px 100px 30px; }
                            .footer-bar { position: running(footer); }
                            @page { margin: 1cm; }
                        }
                    </style>
                </head>
                <body onload="window.print()">
                    <div class="page">
                        <div class="header">
                            <div class="header-top">
                                ${clinicLogo ? `<img src="${clinicLogo}" style="height: 80px; width: auto; object-fit: contain;">` : '<div></div>'}
                                <h1 class="clinic-name">${clinicTitle}</h1>
                                <div style="width: 80px"></div>
                            </div>
                            <div class="plan-badge">Treatment Plan</div>
                            <div style="font-size: 12px; font-weight: 600; color: #64748B;">Date: ${dateStr}</div>
                        </div>

                        <div class="patient-info-bar">
                            <div style="display: flex; align-items: center; gap: 15px;">
                                <span style="font-size: 10px; font-weight: 800; color: #94A3B8; text-transform: uppercase; letter-spacing: 1px;">Patient:</span>
                                <span style="font-size: 20px; font-weight: 800; color: #0F172A;">${patientName}</span>
                            </div>
                            <div style="font-size: 13px; font-weight: 700; color: #64748B;">No: ${patientNo}</div>
                        </div>

                        <div class="chart-section">
                            <div class="chart-title">
                                <span>🦷</span> DENTAL CHART - FDI NOTATION
                            </div>
                            
                            <div style="display: flex; flex-direction: column; gap: 20px;">
                                <div>
                                    <p style="text-align: center; font-size: 8px; color: #94A3B8; font-weight: 800; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 1px;">▲ Maxillary (Upper)</p>
                                    <div style="display: flex; gap: 20px; justify-content: center;">
                                        <div style="display: flex; gap: 5px;">${renderLollipopTeeth([18, 17, 16, 15, 14, 13, 12, 11], true)}</div>
                                        <div style="width: 2px; background: #FCD34D; border-radius: 1px;"></div>
                                        <div style="display: flex; gap: 5px;">${renderLollipopTeeth([21, 22, 23, 24, 25, 26, 27, 28], true)}</div>
                                    </div>
                                </div>

                                <div style="border-top: 1px solid #F1F5F9; padding-top: 20px;">
                                    <div style="display: flex; gap: 20px; justify-content: center;">
                                        <div style="display: flex; gap: 5px;">${renderLollipopTeeth([48, 47, 46, 45, 44, 43, 42, 41], false)}</div>
                                        <div style="width: 2px; background: #FCD34D; border-radius: 1px;"></div>
                                        <div style="display: flex; gap: 5px;">${renderLollipopTeeth([31, 32, 33, 34, 35, 36, 37, 38], false)}</div>
                                    </div>
                                    <p style="text-align: center; font-size: 8px; color: #94A3B8; font-weight: 800; margin-top: 10px; text-transform: uppercase; letter-spacing: 1px;">▼ Mandibular (Lower)</p>
                                </div>
                            </div>

                            <div style="margin-top: 20px; display: flex; justify-content: center; gap: 15px; border-top: 1px solid #F1F5F9; padding-top: 15px;">
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <div style="width: 10px; height: 10px; border: 1px solid #CBD5E1; background: #FFFFFF; border-radius: 2px;"></div>
                                    <span style="font-size: 10px; font-weight: 700; color: #64748B; text-transform: uppercase;">Healthy</span>
                                </div>
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <div style="width: 10px; height: 10px; background: #A18262; border-radius: 2px;"></div>
                                    <span style="font-size: 10px; font-weight: 700; color: #64748B; text-transform: uppercase;">Cavity</span>
                                </div>
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <div style="width: 10px; height: 10px; background: #FFD700; border-radius: 2px;"></div>
                                    <span style="font-size: 10px; font-weight: 700; color: #64748B; text-transform: uppercase;">Crown</span>
                                </div>
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <div style="width: 10px; height: 10px; background: #94A3B8; border-radius: 2px;"></div>
                                    <span style="font-size: 10px; font-weight: 700; color: #64748B; text-transform: uppercase;">Implant</span>
                                </div>
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <div style="width: 10px; height: 10px; background: #9333EA; border-radius: 2px;"></div>
                                    <span style="font-size: 10px; font-weight: 700; color: #64748B; text-transform: uppercase;">Composite</span>
                                </div>
                            </div>
                        </div>

                        <div class="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Tooth/Teeth</th>
                                        <th>Diagnosis/Findings</th>
                                        <th>Listed Procedure</th>
                                        <th>Proc. Code</th>
                                        <th style="text-align: right;">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${tableRows}
                                </tbody>
                                <tfoot>
                                    <tr class="total-row">
                                        <td colspan="5" style="padding: 15px; text-align: right; font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">TOTAL ESTIMATED COST</td>
                                        <td style="padding: 15px; text-align: right; font-size: 18px; font-weight: 900;">${(item ? parseFloat(item.cost || 0) : totalPlannedCost).toLocaleString()} ${clinicSettings?.currency || 'Ksh'}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>

                        <div style="margin-top: 40px; display: flex; justify-content: flex-end;">
                            <div style="text-align: right; font-size: 10px; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 0.5px;">
                                ${clinicSettings?.address?.split(',')[0] || 'SIAYA'}, ${dateStr}
                            </div>
                        </div>

                        <div class="signature-section">
                            <div class="sig-line"></div>
                            <div class="sig-label">Stamp and signature</div>
                        </div>

                        <div class="footer-bar">
                            <span style="font-weight: 800; letter-spacing: 1px;">${clinicSettings?.address || 'P.O.BOX 360 - 40600 - SIAYA'}</span>
                            <div style="display: flex; gap: 20px; opacity: 0.9;">
                                <span>Tel: ${clinicSettings?.phone || '(+254) 710254109'} | Email: ${clinicSettings?.email || 'kenyadentalclinic@gmail.com'}</span>
                            </div>
                        </div>
                    </div>
                </body>
            </html>
        `);
        printWindow.document.close();
    }, [patient, clinicSettings, allPlanItems, totalPlannedCost, dentalCharts]);


    // --- Treatment Plan Ledger Component ---
    const TreatmentPlanLedger = () => (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 pt-10 border-t border-slate-100">
            <div className="flex items-center justify-between px-2">
                <h3 className="text-xl font-bold text-[#0A1D37] tracking-tight uppercase">Treatment Plan</h3>
                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        onClick={() => doPrintTreatmentPlan()}
                        className="h-10 px-6 rounded-xl border-slate-200 font-bold text-[10px] uppercase tracking-widest gap-2 bg-white hover:bg-slate-50 transition-all text-[#00A8E8]"
                    >
                        <Printer size={14} /> Print All
                    </Button>
                    <Button
                        onClick={() => setAddProcedureOpen(true)}
                        className="h-10 px-6 rounded-xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-bold text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100 active:scale-95 transition-all"
                    >
                        <Plus size={16} /> Add Procedure
                    </Button>
                </div>
            </div>

            <Card className="border-0 shadow-lg shadow-gray-100/40 rounded-[32px] overflow-hidden bg-white ring-1 ring-slate-100/50">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-[#F8FAFC]/50 border-b border-slate-100 text-slate-400">
                            <tr className="text-[10px] font-bold uppercase tracking-widest">
                                <th className="px-8 py-5 text-left font-bold">Date</th>
                                <th className="px-8 py-5 text-left font-bold">Tooth/Teeth</th>
                                <th className="px-8 py-5 text-left font-bold">Diagnosis</th>
                                <th className="px-8 py-5 text-left font-bold">Required Treatment</th>
                                <th className="px-8 py-5 text-left font-bold">Code</th>
                                <th className="px-8 py-5 text-right font-bold">Amount</th>
                                <th className="px-8 py-5 text-center font-bold">Status</th>
                                <th className="px-8 py-5 text-center font-bold">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {allPlanItems.length > 0 ? (
                                allPlanItems.map((item: any) => (
                                    <tr key={item.id} className={cn(
                                        "group transition-colors",
                                        item.status === 'Completed'
                                            ? "bg-emerald-50/30 hover:bg-emerald-50/60"
                                            : "hover:bg-slate-50/50"
                                    )}>
                                        <td className="px-8 py-6 text-xs font-bold text-slate-500">{format(new Date(item.created || activePlan.created), 'dd/MM/yyyy')}</td>
                                        <td className="px-8 py-6 text-xs font-bold text-[#0A1D37]">
                                            {item.tooth_number ? (
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-black text-[13px]">{item.tooth_number.split(',').length}</span>
                                                    <span className="text-slate-400 font-medium">({item.tooth_number})</span>
                                                </div>
                                            ) : 'GLOBAL'}
                                        </td>
                                        <td className="px-8 py-6 text-[11px] font-bold text-slate-400 uppercase leading-relaxed max-w-[200px]">
                                            {item.diagnosis || '—'}
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.procedure_color || '#00A8E8' }} />
                                                <span className="text-sm font-bold text-[#0A1D37] uppercase tracking-tight">{item.procedure_name}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className="font-bold text-[11px] text-[#003B73] uppercase tracking-wider">
                                                {item.procedure_code}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6 text-right font-black text-sm text-[#0A1D37]">
                                            {formatCurrency(item.cost)}
                                        </td>
                                        <td className="px-6 py-6 text-center">
                                            <div className="flex items-center justify-center gap-1.5">
                                                {/* Status badge + toggle */}
                                                <button
                                                    onClick={() => completePlanItemMutation.mutate({ itemId: item.id, done: item.status !== 'Completed' })}
                                                    disabled={completePlanItemMutation.isPending}
                                                    title={item.status === 'Completed' ? 'Mark as Pending' : 'Mark as Done'}
                                                    className={cn(
                                                        "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95",
                                                        item.status === 'Completed'
                                                            ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                                                            : "bg-slate-100 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600"
                                                    )}
                                                >
                                                    {item.status === 'Completed'
                                                        ? <><Check size={11} /> Done</>
                                                        : <><XCircle size={11} /> Pending</>
                                                    }
                                                </button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => doPrintTreatmentPlan(item)}
                                                    className="h-8 w-8 rounded-lg text-slate-300 hover:text-[#00A8E8] transition-all"
                                                >
                                                    <Printer size={14} />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => {
                                                        setEditingPlanItem(item);
                                                        setAddProcedureOpen(true);
                                                    }}
                                                    className="h-8 w-8 rounded-lg text-slate-300 hover:text-emerald-500 transition-all"
                                                >
                                                    <Edit2 size={14} />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => {
                                                        if (confirm("Are you sure you want to remove this procedure?")) {
                                                            deletePlanItemMutation.mutate(item.id);
                                                        }
                                                    }}
                                                    className="h-8 w-8 rounded-lg text-slate-300 hover:text-rose-500 transition-all"
                                                >
                                                    {deletePlanItemMutation.isPending ? <Loader2 className="animate-spin" size={12} /> : <Trash2 size={14} />}
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} className="px-8 py-16 text-center">
                                        <div className="flex flex-col items-center gap-3 opacity-20">
                                            <ListTodo size={32} />
                                            <p className="font-bold text-[10px] uppercase tracking-widest">No Planned Procedures</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                        <tfoot className="bg-[#E0F2FE]/40 border-t-[2px] border-[#0A1D37]">
                            <tr>
                                <td colSpan={6} className="px-8 py-6 text-right text-xs font-bold uppercase text-[#0A1D37] tracking-widest">TOTAL:</td>
                                <td className="px-8 py-6 text-right text-lg font-black text-[#0A1D37] tracking-tight">
                                    {formatCurrency(totalPlannedCost)} <span className="text-[10px] ml-1 uppercase opacity-60">Ksh</span>
                                </td>
                                <td />
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </Card>

            <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-[#0A1D37]">
                            <FileText size={18} />
                        </div>
                        <h4 className="text-[14px] font-black uppercase text-[#0A1D37] tracking-[0.05em]">Notes</h4>
                    </div>
                    {!isEditingNotes && (
                        <Button
                            variant="outline"
                            onClick={() => {
                                setTempNotes(activePlan?.notes || "");
                                setIsEditingNotes(true);
                            }}
                            className="h-10 px-6 rounded-xl border-slate-200 bg-white hover:bg-slate-50 transition-all font-black text-[10px] uppercase tracking-widest flex items-center gap-2"
                        >
                            <Edit2 size={12} /> Edit
                        </Button>
                    )}
                </div>

                {isEditingNotes ? (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                        <textarea
                            value={tempNotes}
                            onChange={(e) => setTempNotes(e.target.value)}
                            placeholder="Add notes about the treatment plan..."
                            className="w-full min-h-[160px] p-8 rounded-[24px] bg-white border-2 border-[#00A8E8]/20 focus:border-[#003B73]/20 transition-all outline-none font-bold text-slate-600 placeholder:text-slate-300 shadow-sm"
                        />
                        <div className="flex justify-end gap-3">
                            <Button
                                variant="ghost"
                                onClick={() => setIsEditingNotes(false)}
                                className="h-11 px-8 rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={() => {
                                    api.patch(`/treatments/plans/${activePlan.id}/`, { notes: tempNotes })
                                        .then(() => {
                                            queryClient.invalidateQueries({ queryKey: ['treatment-plans', id] });
                                            toast.success("Notes synchronized successfully");
                                            setIsEditingNotes(false);
                                        })
                                        .catch(() => toast.error("Failed to sync notes"));
                                }}
                                className="h-11 px-10 rounded-xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100"
                            >
                                <Save size={14} /> Save
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="p-16 bg-[#F9FBFF] rounded-[32px] border-2 border-dashed border-slate-200/60 flex items-center justify-center text-center transition-all hover:bg-white hover:border-[#00A8E8]/20 group">
                        <p className="text-sm font-bold text-slate-400 italic max-w-4xl leading-relaxed group-hover:text-slate-500">
                            {activePlan?.notes || "No notes added. Click \"Edit\" to add notes about the treatment plan."}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );

    // --- Components for Tab Content ---

    const BooleanRadioGroup = ({ value, label, subLabel, onChange }: any) => (
        <div className="flex flex-col gap-4">
            <div>
                <Label className="text-[11px] font-black uppercase text-slate-500 tracking-widest">{label}</Label>
                {subLabel && <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold">{subLabel}</p>}
            </div>
            <RadioGroup
                value={value ? "Yes" : "No"}
                onValueChange={(v) => onChange(v === "Yes")}
                className="flex gap-10 mt-1"
            >
                <div className="flex items-center gap-3">
                    <RadioGroupItem value="Yes" id={`${label} - yes`} className="w-5 h-5" />
                    <Label htmlFor={`${label} - yes`} className="text-xs font-black text-slate-600 cursor-pointer">Yes</Label>
                </div>
                <div className="flex items-center gap-3">
                    <RadioGroupItem value="No" id={`${label} - no`} className="w-5 h-5" />
                    <Label htmlFor={`${label} - no`} className="text-xs font-black text-slate-600 cursor-pointer">No</Label>
                </div>
            </RadioGroup>
        </div>
    );

    const HistoryCheckbox = ({ id: fieldId, label, checked, onChange, icon: Icon }: any) => (
        <div
            onClick={() => onChange(!checked)}
            className={cn(
                "flex items-center justify-between p-5 rounded-2xl bg-white border-2 transition-all cursor-pointer group shadow-sm",
                checked ? "border-[#00A8E8] bg-blue-50/20" : "border-slate-50 hover:border-slate-100 hover:bg-slate-50"
            )}
        >
            <div className="flex items-center gap-4">
                <Checkbox
                    id={fieldId}
                    checked={checked}
                    onCheckedChange={(v) => onChange(v)}
                    className="w-5 h-5 border-slate-200 data-[state=checked]:bg-[#003B73] data-[state=checked]:border-[#003B73] rounded-md"
                />
                <Label htmlFor={fieldId} className={cn("text-xs font-black uppercase tracking-tight cursor-pointer", checked ? "text-[#0A1D37]" : "text-slate-400 group-hover:text-slate-600")}>
                    {label}
                </Label>
            </div>
            {Icon && <Icon size={16} className={cn("transition-colors", checked ? "text-[#00A8E8]" : "text-slate-200")} />}
        </div>
    );

    // --- Render Logic -----------------------------------------------------------

    if (patientLoading || clinicalLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-12 h-12 animate-spin text-[#00A8E8]" />
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Opening Patient Vault...</p>
                </div>
            </div>
        );
    }

    if (patientError || !patient) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-[40px] shadow-xl">
                <AlertCircle className="w-20 h-20 text-rose-400 mb-6" />
                <h1 className="text-3xl font-black text-[#0A1D37] mb-2 tracking-tighter">System Access Restriced</h1>
                <p className="text-slate-500 font-bold mb-8">The requested patient record could not be located in the primary EHR cluster.</p>
                <Button onClick={() => navigate('/patients')} className="h-14 px-10 rounded-2xl bg-[#0A1D37] text-white font-black uppercase text-xs tracking-widest active:scale-95 transition-all">? Return to Registry</Button>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-1000 max-w-[1600px] mx-auto pb-20">
            {/* 1. Header Command Center */}
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
                {/* Profile Identity */}
                <div className="xl:col-span-3 bg-white rounded-[40px] p-10 shadow-2xl shadow-slate-200/50 border border-slate-50 flex flex-col md:flex-row items-center md:items-start gap-10 group transition-all hover:shadow-blue-50/50">
                    <div className="w-36 h-36 rounded-[40px] bg-slate-50 border border-slate-100 flex items-center justify-center text-[#0A1D37] text-4xl font-black shadow-inner group-hover:scale-105 transition-transform duration-500">
                        {(patient.first_name?.[0] || 'W') + (patient.last_name?.[0] || 'O')}
                    </div>
                    <div className="flex-1 space-y-6 text-center md:text-left pt-2">
                        <div className="space-y-2">
                            <p className="text-[11px] font-black text-[#00A8E8] uppercase tracking-[0.3em] pl-1 opacity-70">
                                Patient Identifier — P-{String(patient.id).padStart(5, '0')}
                            </p>
                            <h1 className="text-5xl font-black text-[#0A1D37] tracking-tighter capitalize leading-none">
                                {patient.first_name || 'wanjiru'} {patient.last_name || 'omolo'}
                            </h1>
                        </div>
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-10 gap-y-4">
                            <div className="flex items-center gap-3 text-slate-500 bg-slate-50/50 px-4 py-2 rounded-2xl border border-slate-100/50">
                                <Calendar size={18} className="text-slate-400" />
                                <span className="text-sm font-bold">{patient.date_of_birth ? format(new Date(patient.date_of_birth), 'dd/MM/yyyy') : 'N/A'} <span className="text-slate-300 font-medium ml-1">({patientAge})</span></span>
                            </div>
                            <div className="flex items-center gap-3 text-[#00A8E8] bg-blue-50/30 px-4 py-2 rounded-2xl border border-blue-100/30">
                                <Phone size={18} />
                                <span className="text-sm font-black tracking-tight">{patient.phone_number || '07936100000'}</span>
                            </div>
                            <div className="flex items-center gap-3 text-slate-500 bg-slate-50/50 px-4 py-2 rounded-2xl border border-slate-100/50">
                                <MapPin size={18} className="text-slate-400" />
                                <span className="text-sm font-bold">{patient.residence || 'uthuri'}</span>
                            </div>
                            <Badge className="bg-[#00A8E8]/10 text-[#00A8E8] border border-blue-100/50 rounded-2xl px-5 py-2 font-black text-[10px] uppercase tracking-widest flex items-center gap-3 shadow-sm">
                                <Shield size={14} />
                                {patient.insurance_name || 'Cooperative Bank'}
                            </Badge>
                        </div>
                    </div>
                </div>

                {/* Financial Health Analysis */}
                <Card className="rounded-[40px] bg-[#F8FAFC] border-0 shadow-2xl shadow-slate-200/50 p-10 space-y-8 flex flex-col justify-center">
                    <div className="space-y-4">
                        <div className="flex justify-between items-center group/item">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover/item:text-slate-500 transition-colors">Created on</span>
                            <span className="text-sm font-black text-[#0A1D37]">{financialSummary.createdDate}</span>
                        </div>
                        <div className="h-px bg-slate-200/50 w-full" />
                        <div className="flex justify-between items-center group/item text-[#0A1D37]">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover/item:text-slate-500 transition-colors">Total Billing</span>
                            <span className="text-sm font-black">{formatCurrency(financialSummary.total)}</span>
                        </div>
                        <div className="flex justify-between items-center group/item text-emerald-600">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover/item:text-slate-500 transition-colors">Received</span>
                            <span className="text-sm font-black">{formatCurrency(financialSummary.received)}</span>
                        </div>
                        <div className="flex justify-between items-center group/item text-rose-500">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover/item:text-slate-500 transition-colors">Balance Due</span>
                            <span className="text-sm font-black">{formatCurrency(financialSummary.remaining)}</span>
                        </div>
                        <div className="h-px bg-slate-200/50 w-full" />
                        <div className="flex justify-between items-center pt-2">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Last Consult</span>
                            <span className="text-sm font-black text-[#0A1D37]">{financialSummary.lastConsult}</span>
                        </div>
                    </div>
                </Card>
            </div>

            {/* 2. Direct Actions Row */}
            <div className="flex flex-wrap items-center gap-4">
                <Button
                    onClick={() => setMedicalDialogOpen(true)}
                    className="h-14 px-10 bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-[24px] font-black text-[11px] uppercase tracking-[0.2em] shadow-2xl shadow-blue-200/50 flex items-center gap-4 active:scale-95 transition-all group"
                >
                    <ClipboardCheck size={20} className="group-hover:rotate-12 transition-transform" />
                    Medical Record
                </Button>
                <Button
                    onClick={() => setAddAppointmentOpen(true)}
                    className="h-14 px-10 bg-[#00A8E8] hover:bg-[#0096D1] text-white rounded-[24px] font-black text-[11px] uppercase tracking-[0.2em] shadow-2xl shadow-blue-200/50 flex items-center gap-4 active:scale-95 transition-all group"
                >
                    <Plus size={20} className="group-hover:rotate-90 transition-transform" />
                    New Appointment
                </Button>
                <Button
                    variant="outline"
                    className="h-14 px-10 bg-white border border-slate-100 text-[#0A1D37] rounded-[24px] font-black text-[11px] uppercase tracking-[0.2em] flex items-center gap-4 active:scale-95 transition-all shadow-lg shadow-slate-100 hover:bg-slate-50"
                >
                    <Clock size={20} className="text-[#00A8E8]" />
                    Waiting Room
                </Button>
                {waitingRoomData && (
                    <Button
                        onClick={() => setReleaseDialogOpen(true)}
                        className="h-14 px-10 bg-emerald-500 hover:bg-emerald-600 text-white rounded-[24px] font-black text-[11px] uppercase tracking-[0.2em] shadow-2xl shadow-emerald-200/50 flex items-center gap-4 active:scale-95 transition-all group animate-in fade-in duration-500"
                    >
                        <CheckCircle2 size={20} className="group-hover:scale-110 transition-transform" />
                        Finalize &amp; Release
                    </Button>
                )}
            </div>

            {/* ── Finalize & Release Dialog ───────────────────────────────────── */}
            <Dialog open={releaseDialogOpen} onOpenChange={setReleaseDialogOpen}>
                <DialogContent className="max-w-[500px] rounded-[36px] p-0 overflow-hidden border-0 shadow-2xl bg-white">
                    <DialogHeader className="p-8 pb-5 bg-gradient-to-br from-emerald-50 to-teal-50 border-b border-emerald-100">
                        <DialogTitle className="text-xl font-black tracking-tight flex items-center gap-4 text-[#0A1D37]">
                            <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-emerald-500 shadow-sm border border-emerald-100">
                                <CheckCircle2 size={28} />
                            </div>
                            <div>
                                <p className="leading-tight">Finalize Consultation</p>
                                <DialogDescription className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">
                                    {patient?.first_name} {patient?.last_name}
                                </DialogDescription>
                            </div>
                        </DialogTitle>
                    </DialogHeader>
                    <div className="p-8 space-y-6">
                        <div className="space-y-3">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Procedures this visit</p>
                            {allPlanItems.length === 0 ? (
                                <div className="p-4 rounded-2xl bg-slate-50 text-sm font-bold text-slate-400 text-center">No procedures on record</div>
                            ) : (
                                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                                    {allPlanItems.map((item: any) => (
                                        <div key={item.id} className={cn(
                                            "flex items-center justify-between p-4 rounded-2xl border transition-all",
                                            item.status === 'Completed'
                                                ? "bg-emerald-50/50 border-emerald-100"
                                                : "bg-slate-50/50 border-slate-100"
                                        )}>
                                            <div className="flex items-center gap-3">
                                                <div className={cn(
                                                    "w-2.5 h-2.5 rounded-full flex-shrink-0",
                                                    item.status === 'Completed' ? "bg-emerald-400" : "bg-slate-300"
                                                )} />
                                                <div>
                                                    <p className="text-xs font-black text-[#0A1D37] uppercase">{item.procedure_name}</p>
                                                    {item.tooth_number && <p className="text-[10px] text-slate-400 font-bold">Tooth {item.tooth_number}</p>}
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => completePlanItemMutation.mutate({ itemId: item.id, done: item.status !== 'Completed' })}
                                                disabled={completePlanItemMutation.isPending}
                                                className={cn(
                                                    "text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl transition-all active:scale-95",
                                                    item.status === 'Completed'
                                                        ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                                                        : "bg-white border border-slate-200 text-slate-500 hover:border-emerald-300 hover:text-emerald-600"
                                                )}
                                            >
                                                {item.status === 'Completed' ? '✓ Done' : 'Mark Done'}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 flex gap-3">
                            <AlertTriangle size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
                            <p className="text-xs font-bold text-amber-700 leading-relaxed">
                                Releasing the patient marks the consultation <strong>Completed</strong>, removes them from the active waiting room, and auto-syncs the linked appointment.
                            </p>
                        </div>
                    </div>
                    <div className="p-8 pt-0 flex justify-end gap-3">
                        <Button variant="ghost" onClick={() => setReleaseDialogOpen(false)} className="h-11 px-7 rounded-xl font-black text-[11px] uppercase tracking-widest text-slate-400 hover:bg-slate-100">
                            Cancel
                        </Button>
                        <Button
                            onClick={() => waitingRoomData && releasePatientMutation.mutate(waitingRoomData.id)}
                            disabled={releasePatientMutation.isPending}
                            className="h-11 px-9 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-[11px] uppercase tracking-widest shadow-lg shadow-emerald-100 active:scale-95 transition-all"
                        >
                            {releasePatientMutation.isPending
                                ? <><Loader2 size={14} className="mr-2 animate-spin" /> Releasing...</>
                                : <><CheckCircle2 size={14} className="mr-2" /> Release Patient</>
                            }
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* 3. Clinical Hub (Tabs) */}
            <Card className="rounded-[40px] border-0 shadow-2xl shadow-slate-200/50 bg-white overflow-hidden p-0 border-t border-slate-50 transition-all">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    {/* High-Density Tab Bar */}
                    <div className="px-8 pt-8 border-b border-slate-50 overflow-hidden">
                        <TabsList className="bg-transparent h-auto p-0 flex flex-nowrap justify-between w-full pb-0 gap-x-2">
                            {[
                                { id: 'complains', label: 'Complains', icon: FileText, count: 0 },
                                { id: 'procedures', label: 'Procedures', icon: Activity, count: allPlanItems.length },
                                { id: 'payments', label: 'Payments', icon: Wallet, count: (Array.isArray(payments) ? payments : (payments?.results || [])).length },
                                { id: 'appointments', label: 'Appointments', icon: Calendar, count: appointmentCount },
                                { id: 'invoices', label: 'Invoices', icon: DollarSign, count: (Array.isArray(invoices) ? invoices : (invoices?.results || [])).length },
                                { id: 'xrays', label: 'X-Rays', icon: Image, count: (Array.isArray(documents) ? documents : []).length },
                                { id: 'prescriptions', label: 'Prescriptions', icon: Pill, count: (Array.isArray(prescriptions) ? prescriptions : []).length },
                                { id: 'insurance', label: 'Insurance', icon: Shield, count: null },
                                { id: 'sms', label: 'SMS', icon: MessageCircle, count: null },
                            ].map(tab => (
                                <TabsTrigger
                                    key={tab.id}
                                    value={tab.id}
                                    className="p-0 bg-transparent border-0 data-[state=active]:bg-transparent data-[state=active]:text-[#00A8E8] text-slate-400 group relative pb-4 transition-all flex-shrink-0"
                                >
                                    <div className="flex items-center gap-2 font-black text-[10px] uppercase tracking-wider">
                                        <tab.icon size={16} className={cn("transition-all duration-300", activeTab === tab.id ? "text-[#00A8E8] scale-110" : "text-slate-300 group-hover:text-slate-400")} />
                                        <span className="hidden sm:inline">{tab.label}</span>
                                        {tab.count !== null && (
                                            <div className={cn(
                                                "w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black transition-all duration-500",
                                                activeTab === tab.id ? "bg-[#003B73] text-white shadow-lg" : "bg-blue-50 text-[#00A8E8]"
                                            )}>
                                                {tab.count}
                                            </div>
                                        )}
                                    </div>
                                    {activeTab === tab.id && (
                                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#00A8E8] rounded-t-full shadow-lg shadow-blue-200"></div>
                                    )}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </div>

                    <div className="p-10 min-h-[600px] bg-white relative">
                        {/* -- Procedures Tab -- */}
                        <TabsContent value="procedures" className="mt-0 space-y-10 animate-in fade-in duration-500">
                            <div className="flex bg-[#F8FAFC] p-2 rounded-[28px] border border-slate-100 w-fit shadow-inner">
                                <button
                                    onClick={() => setProcedureTab('initial')}
                                    className={cn(
                                        "px-10 py-3 rounded-[20px] font-black text-[10px] uppercase tracking-[0.2em] transition-all",
                                        procedureTab === 'initial' ? "bg-white text-[#0A1D37] shadow-xl" : "text-slate-400 hover:text-slate-600"
                                    )}
                                >
                                    Initial
                                </button>
                                <button
                                    onClick={() => setProcedureTab('current')}
                                    className={cn(
                                        "px-12 py-3 rounded-[20px] font-black text-[10px] uppercase tracking-[0.2em] transition-all",
                                        procedureTab === 'current' ? "bg-[#00A8E8] text-white shadow-xl shadow-blue-200/50" : "text-slate-400 hover:text-slate-600"
                                    )}
                                >
                                    Current
                                </button>
                                <button
                                    onClick={() => setProcedureTab('plan')}
                                    className={cn(
                                        "px-10 py-3 rounded-[20px] font-black text-[10px] uppercase tracking-[0.2em] transition-all",
                                        procedureTab === 'plan' ? "bg-white text-[#0A1D37] shadow-xl" : "text-slate-400 hover:text-slate-600"
                                    )}
                                >
                                    Treatment Plan
                                </button>
                            </div>

                            {procedureTab === 'plan' ? (
                                <TreatmentPlanLedger />
                            ) : (
                                <div className="space-y-10 animate-in fade-in duration-500">
                                    <div className="flex items-center justify-between px-2">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-2xl bg-[#003B73] flex items-center justify-center text-white shadow-lg">
                                                <Heart size={20} />
                                            </div>
                                            <div>
                                                <h3 className="text-2xl font-black text-[#0A1D37] tracking-tighter uppercase">{procedureTab === 'initial' ? 'Initial Dental Conditions' : 'Current Dental State'}</h3>
                                                <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mt-0.5">Click on a tooth to add a condition</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="animate-in zoom-in-95 duration-700 bg-white rounded-[40px] p-8 border border-slate-100 shadow-sm transition-all hover:shadow-xl hover:shadow-blue-50/50">
                                        <FDIChart
                                            mode={procedureTab === 'initial' ? 'Initial' : 'Current'}
                                            onToothClick={handleToothClick}
                                            passengerConditions={Array.isArray(dentalCharts) ? dentalCharts : (dentalCharts?.results || [])}
                                        />
                                    </div>

                                    {procedureTab === 'initial' && (
                                        <div className="space-y-10">
                                            <div className="space-y-6">
                                                <div className="flex items-center justify-between border-b border-slate-100 pb-4 px-2">
                                                    <div className="flex items-center gap-4">
                                                        <h4 className="text-lg font-black text-[#0A1D37] tracking-tighter uppercase">Recorded Conditions</h4>
                                                        <Badge className="bg-blue-50 text-[#00A8E8] border-0 rounded-full font-black text-[10px] px-3">
                                                            {(Array.isArray(dentalCharts) ? dentalCharts : (dentalCharts?.results || [])).length} Records
                                                        </Badge>
                                                    </div>
                                                    <Button
                                                        onClick={() => {
                                                            setSelectedTeeth([]);
                                                            setAddConditionOpen(true);
                                                        }}
                                                        className="h-9 px-6 rounded-xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100"
                                                    >
                                                        <Plus size={14} /> Add Condition
                                                    </Button>
                                                </div>

                                                <Card className="border-0 shadow-lg shadow-gray-100/40 rounded-[32px] overflow-hidden bg-white ring-1 ring-slate-100/50">
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full">
                                                            <thead className="bg-[#F8FAFC]/50 border-b border-slate-100 text-slate-400">
                                                                <tr className="text-[10px] font-bold uppercase tracking-widest">
                                                                    <th className="px-8 py-5 text-left font-bold">Tooth</th>
                                                                    <th className="px-8 py-5 text-left font-bold">Condition / Diagnosis</th>
                                                                    <th className="px-8 py-5 text-left font-bold">Severity</th>
                                                                    <th className="px-8 py-5 text-left font-bold">Notes</th>
                                                                    <th className="px-8 py-5 text-left font-bold">Date</th>
                                                                    <th className="px-8 py-5 text-center font-bold">Actions</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-slate-50">
                                                                {(Array.isArray(dentalCharts) ? dentalCharts : (dentalCharts?.results || [])).length > 0 ? (
                                                                    (Array.isArray(dentalCharts) ? dentalCharts : (dentalCharts?.results || [])).map((item: any) => (
                                                                        <tr key={item.id} className="group hover:bg-slate-50/50 transition-colors">
                                                                            <td className="px-8 py-6 text-sm font-black text-[#0A1D37]">{item.tooth_number}</td>
                                                                            <td className="px-8 py-6">
                                                                                <div className="flex flex-col">
                                                                                    <span className="text-sm font-black text-[#0A1D37] uppercase tracking-tight">{item.condition}</span>
                                                                                    {item.diagnosis && <span className="text-[10px] font-bold text-slate-300 uppercase">[{item.diagnosis_code}] {item.diagnosis}</span>}
                                                                                </div>
                                                                            </td>
                                                                            <td className="px-8 py-6">
                                                                                <Badge className={cn(
                                                                                    "font-black text-[9px] uppercase tracking-widest border-0 px-2.5",
                                                                                    item.severity === 'Mild' ? "bg-yellow-50 text-yellow-600" :
                                                                                        item.severity === 'Moderate' ? "bg-orange-50 text-orange-600" :
                                                                                            "bg-red-50 text-red-600"
                                                                                )}>
                                                                                    {item.severity}
                                                                                </Badge>
                                                                            </td>
                                                                            <td className="px-8 py-6 text-[11px] font-bold text-slate-400 max-w-[200px] truncate">{item.notes || '---'}</td>
                                                                            <td className="px-8 py-6 text-sm font-bold text-slate-500">{item.date ? format(new Date(item.date), 'dd/MM/yyyy') : '---'}</td>
                                                                            <td className="px-8 py-6 text-center">
                                                                                <div className="flex items-center justify-center gap-2">
                                                                                    <Button
                                                                                        variant="ghost" size="icon"
                                                                                        onClick={() => {
                                                                                            setEditingCondition(item);
                                                                                            setAddConditionOpen(true);
                                                                                        }}
                                                                                        className="h-8 w-8 rounded-lg text-slate-300 hover:text-emerald-500 transition-colors"
                                                                                    >
                                                                                        <Edit2 size={14} />
                                                                                    </Button>
                                                                                    <Button
                                                                                        variant="ghost" size="icon"
                                                                                        onClick={() => deleteChartItemMutation.mutate(item.id)}
                                                                                        disabled={deleteChartItemMutation.isPending}
                                                                                        className="h-8 w-8 rounded-lg text-slate-300 hover:text-rose-500 transition-colors"
                                                                                    >
                                                                                        {deleteChartItemMutation.isPending ? <Loader2 className="animate-spin" size={14} /> : <Trash2 size={14} />}
                                                                                    </Button>
                                                                                </div>
                                                                            </td>
                                                                        </tr>
                                                                    ))
                                                                ) : (
                                                                    <tr>
                                                                        <td colSpan={6} className="px-8 py-20 text-center">
                                                                            <div className="flex flex-col items-center gap-3 opacity-20">
                                                                                <Activity size={40} />
                                                                                <p className="font-black text-[10px] uppercase tracking-widest">No initial conditions recorded. Click on a tooth to add one.</p>
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </Card>
                                            </div>
                                        </div>
                                    )}

                                    {procedureTab === 'current' && <TreatmentPlanLedger />}
                                </div>
                            )}
                        </TabsContent>

                        {/* -- Complains Tab -- */}
                        <TabsContent value="complains" className="mt-0 pb-20 animate-in fade-in duration-500" >
                            <div className="flex items-center justify-between px-2 mb-8">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-[#00A8E8]">
                                        <ClipboardCheck size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-[#0A1D37] tracking-tighter">Presenting Complains</h3>
                                        <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mt-0.5">Filled by the dentist during consultation</p>
                                    </div>
                                </div>
                            </div>

                            <Accordion type="multiple" defaultValue={['complaint', 'medical', 'allergies', 'dental']} className="space-y-6">
                                {/* 1. Chief Complaint / Notes */}
                                <AccordionItem value="complaint" className="border-0 bg-[#F9FAFB]/50 rounded-[32px] overflow-hidden">
                                    <AccordionTrigger className="px-8 h-16 hover:no-underline hover:bg-slate-50 transition-colors border-0">
                                        <span className="flex items-center gap-4 text-left">
                                            <span className="w-9 h-9 rounded-xl bg-white shadow-sm flex items-center justify-center text-[#00A8E8]">
                                                <Edit2 size={18} />
                                            </span>
                                            <span className="font-black text-xs text-[#0A1D37] uppercase tracking-[0.2em]">Chief Complaint / Notes</span>
                                        </span>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-8 pt-4 space-y-6 bg-white mx-1.5 mb-1.5 rounded-b-[30px]">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                            <div className="space-y-4">
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] ml-1">Presenting Complaint</Label>
                                                <textarea
                                                    value={formState.chief_complaint || ''}
                                                    onChange={(e) => handleFieldChange('chief_complaint', e.target.value)}
                                                    placeholder="Describe the patient's chief complaint, symptoms, and reason for visit..."
                                                    className="w-full min-h-[160px] p-8 rounded-3xl bg-slate-50/50 border-2 border-transparent transition-all outline-none font-bold text-slate-700 placeholder:text-slate-300 focus:bg-white focus:border-[#003B73]/10 resize-none"
                                                />
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>

                                {/* 2. Medical History */}
                                <AccordionItem value="medical" className="border-0 bg-[#F9FAFB]/50 rounded-[32px] overflow-hidden">
                                    <AccordionTrigger className="px-8 h-16 hover:no-underline hover:bg-slate-50 transition-colors border-0">
                                        <span className="flex items-center gap-4 text-left">
                                            <span className="w-9 h-9 rounded-xl bg-white shadow-sm flex items-center justify-center text-rose-500">
                                                <Heart size={18} />
                                            </span>
                                            <span className="font-black text-xs text-[#0A1D37] uppercase tracking-[0.2em]">Medical History</span>
                                        </span>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-10 pt-6 space-y-12 bg-white mx-1.5 mb-1.5 rounded-b-[30px]">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                            <HistoryCheckbox id="heart" label="Heart Problems" checked={formState.heart_problems} onChange={(v: any) => handleFieldChange('heart_problems', v)} />
                                            <HistoryCheckbox id="blood" label="Blood Disorders" checked={formState.blood_disorders} onChange={(v: any) => handleFieldChange('blood_disorders', v)} />
                                            <HistoryCheckbox id="diabetes" label="Diabetes" checked={formState.diabetes} onChange={(v: any) => handleFieldChange('diabetes', v)} />
                                            <HistoryCheckbox id="epilepsy" label="Epilepsy" checked={formState.epilepsy} onChange={(v: any) => handleFieldChange('epilepsy', v)} />
                                            <HistoryCheckbox id="tb" label="Tuberculosis" checked={formState.tuberculosis} onChange={(v: any) => handleFieldChange('tuberculosis', v)} />
                                            <HistoryCheckbox id="kidney" label="Kidney Problems" checked={formState.kidney_problems} onChange={(v: any) => handleFieldChange('kidney_problems', v)} />
                                            <HistoryCheckbox id="asthma" label="Asthma" checked={formState.asthma} onChange={(v: any) => handleFieldChange('asthma', v)} />
                                            <HistoryCheckbox id="anemia" label="Anemia" checked={formState.anemia} onChange={(v: any) => handleFieldChange('anemia', v)} />
                                            <HistoryCheckbox id="liver" label="Liver Conditions" checked={formState.liver_conditions} onChange={(v: any) => handleFieldChange('liver_conditions', v)} />
                                            <HistoryCheckbox id="pneumonia" label="Pneumonia" checked={formState.pneumonia} onChange={(v: any) => handleFieldChange('pneumonia', v)} />
                                            <HistoryCheckbox id="rheumatism" label="Rheumatism" checked={formState.rheumatism} onChange={(v: any) => handleFieldChange('rheumatism', v)} />
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-20 gap-y-12 pt-4">
                                            <div className="space-y-8">
                                                <BooleanRadioGroup
                                                    label="Under Medical Supervision?"
                                                    value={formState.under_medical_supervision}
                                                    onChange={(v: any) => handleFieldChange('under_medical_supervision', v)}
                                                />
                                                <div className="space-y-3">
                                                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">If yes, current prescriptions</Label>
                                                    <Input
                                                        value={formState.current_prescriptions || ''}
                                                        onChange={(e) => handleFieldChange('current_prescriptions', e.target.value)}
                                                        placeholder="Prescribed medications..."
                                                        className="h-14 rounded-2xl bg-white border-2 border-slate-50 focus:border-[#003B73]/10 font-bold text-slate-700 placeholder:text-slate-200 transition-all shadow-sm"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-8">
                                                <BooleanRadioGroup
                                                    label="Taking medications related to dental conditions?"
                                                    value={formState.taking_medications_dental}
                                                    onChange={(v: any) => handleFieldChange('taking_medications_dental', v)}
                                                />
                                                <div className="space-y-3">
                                                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">If yes, specify current prescription</Label>
                                                    <Input
                                                        value={formState.dental_prescriptions || ''}
                                                        onChange={(e) => handleFieldChange('dental_prescriptions', e.target.value)}
                                                        placeholder="Current dental prescription..."
                                                        className="h-14 rounded-2xl bg-white border-2 border-slate-50 focus:border-[#003B73]/10 font-bold text-slate-700 placeholder:text-slate-200 transition-all shadow-sm"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-20 gap-y-12">
                                            <div className="space-y-8">
                                                <BooleanRadioGroup
                                                    label="Pregnant?"
                                                    value={formState.is_pregnant}
                                                    onChange={(v: any) => handleFieldChange('is_pregnant', v)}
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Expected Delivery Date</Label>
                                                <Input
                                                    type="date"
                                                    value={formState.expected_delivery_date || ''}
                                                    onChange={(e) => handleFieldChange('expected_delivery_date', e.target.value)}
                                                    className="h-14 rounded-2xl bg-white border-2 border-slate-50 focus:border-[#003B73]/10 font-black text-slate-700 shadow-sm transition-all"
                                                />
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>

                                {/* 3. Allergies */}
                                <AccordionItem value="allergies" className="border-0 bg-[#F9FAFB]/50 rounded-[32px] overflow-hidden">
                                    <AccordionTrigger className="px-8 h-16 hover:no-underline hover:bg-slate-50 transition-colors border-0">
                                        <span className="flex items-center gap-4 text-left">
                                            <span className="w-9 h-9 rounded-xl bg-white shadow-sm flex items-center justify-center text-orange-500">
                                                <AlertTriangle size={18} />
                                            </span>
                                            <span className="font-black text-xs text-[#0A1D37] uppercase tracking-[0.2em]">Allergies</span>
                                        </span>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-10 pt-6 space-y-10 bg-white mx-1.5 mb-1.5 rounded-b-[30px]">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                            <HistoryCheckbox id="alg_antibiotics" label="Antibiotics" checked={formState.allergy_antibiotics} onChange={(v: any) => handleFieldChange('allergy_antibiotics', v)} />
                                            <HistoryCheckbox id="alg_anesthetics" label="Local Anesthetics" checked={formState.allergy_anesthetics} onChange={(v: any) => handleFieldChange('allergy_anesthetics', v)} />
                                            <HistoryCheckbox id="alg_aspirin" label="Aspirin" checked={formState.allergy_aspirin} onChange={(v: any) => handleFieldChange('allergy_aspirin', v)} />
                                            <HistoryCheckbox id="alg_barbiturates" label="Barbiturates" checked={formState.allergy_barbiturates} onChange={(v: any) => handleFieldChange('allergy_barbiturates', v)} />
                                            <HistoryCheckbox id="alg_iodine" label="Iodine Derivatives" checked={formState.allergy_iodine} onChange={(v: any) => handleFieldChange('allergy_iodine', v)} />
                                            <HistoryCheckbox id="alg_maois" label="MAOIs" checked={formState.allergy_maois} onChange={(v: any) => handleFieldChange('allergy_maois', v)} />
                                            <HistoryCheckbox id="alg_sulphur" label="Sulphur" checked={formState.allergy_sulphur} onChange={(v: any) => handleFieldChange('allergy_sulphur', v)} />
                                        </div>
                                        <div className="space-y-4">
                                            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] ml-1">Other Allergies (Not Listed Above)</Label>
                                            <Input
                                                value={formState.other_allergies || ''}
                                                onChange={(e) => handleFieldChange('other_allergies', e.target.value)}
                                                placeholder="E.g.: Latex, Penicillin, Codeine..."
                                                className="h-16 rounded-3xl bg-white border-2 border-slate-50 focus:border-[#003B73]/10 font-bold text-slate-700 placeholder:text-slate-200 transition-all shadow-sm"
                                            />
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>

                                {/* 4. Dental History */}
                                <AccordionItem value="dental" className="border-0 bg-[#F9FAFB]/50 rounded-[32px] overflow-hidden">
                                    <AccordionTrigger className="px-8 h-16 hover:no-underline hover:bg-slate-50 transition-colors border-0">
                                        <span className="flex items-center gap-4 text-left">
                                            <span className="w-9 h-9 rounded-xl bg-white shadow-sm flex items-center justify-center text-purple-500">
                                                <Stethoscope size={18} />
                                            </span>
                                            <span className="font-black text-xs text-[#0A1D37] uppercase tracking-[0.2em]">Dental History</span>
                                        </span>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-10 pt-6 space-y-12 bg-white mx-1.5 mb-1.5 rounded-b-[30px]">
                                        <div className="pb-4 border-b border-slate-50">
                                            <BooleanRadioGroup
                                                label="Has the patient visited a dentist before?"
                                                value={formState.visited_dentist_before}
                                                onChange={(v: any) => handleFieldChange('visited_dentist_before', v)}
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-20 gap-y-12">
                                            <BooleanRadioGroup
                                                label="Signs of facial injuries or fractures?"
                                                value={formState.facial_injuries}
                                                onChange={(v: any) => handleFieldChange('facial_injuries', v)}
                                            />
                                            <div className="flex flex-col gap-6">
                                                <Label className="text-[11px] font-black uppercase text-slate-500 tracking-widest">Thumb or finger sucking?</Label>
                                                <RadioGroup
                                                    value={formState.thumb_sucking || 'No'}
                                                    onValueChange={(v) => handleFieldChange('thumb_sucking', v)}
                                                    className="flex gap-10 mt-1"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <RadioGroupItem value="Yes" id="thumb-yes" className="w-5 h-5" />
                                                        <Label htmlFor="thumb-yes" className="text-xs font-black text-slate-600 cursor-pointer">Yes</Label>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <RadioGroupItem value="No" id="thumb-no" className="w-5 h-5" />
                                                        <Label htmlFor="thumb-no" className="text-xs font-black text-slate-600 cursor-pointer">No</Label>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <RadioGroupItem value="Non-sucker" id="thumb-non" className="w-5 h-5" />
                                                        <Label htmlFor="thumb-non" className="text-xs font-black text-slate-600 cursor-pointer">Non-sucker</Label>
                                                    </div>
                                                </RadioGroup>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-20 gap-y-12 pt-4">
                                            <div className="space-y-3">
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">If yes, until what age?</Label>
                                                <Input
                                                    value={formState.thumb_sucking_age || ''}
                                                    onChange={(e) => handleFieldChange('thumb_sucking_age', e.target.value)}
                                                    placeholder="E.g.: 5 years"
                                                    className="h-14 rounded-2xl bg-white border-2 border-slate-50 focus:border-[#003B73]/10 font-bold text-slate-700 shadow-sm transition-all"
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Dental Hygiene</Label>
                                                <Select value={formState.dental_hygiene || ''} onValueChange={(v) => handleFieldChange('dental_hygiene', v)}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-white border-2 border-slate-50 font-bold text-slate-700 shadow-sm">
                                                        <SelectValue placeholder="-- Select --" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                                                        <SelectItem value="Healthy">Healthy</SelectItem>
                                                        <SelectItem value="Fair">Fair</SelectItem>
                                                        <SelectItem value="Poor">Poor</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-20 gap-y-12">
                                            <div className="space-y-3">
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Cavities</Label>
                                                <Select value={formState.cavities || ''} onValueChange={(v) => handleFieldChange('cavities', v)}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-white border-2 border-slate-50 font-bold text-slate-700 shadow-sm">
                                                        <SelectValue placeholder="-- Select --" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                                                        <SelectItem value="Low">Low</SelectItem>
                                                        <SelectItem value="Moderate">Moderate</SelectItem>
                                                        <SelectItem value="High">High</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-3">
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Patient Attitude towards Treatment</Label>
                                                <Select value={formState.attitude_towards_treatment || ''} onValueChange={(v) => handleFieldChange('attitude_towards_treatment', v)}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-white border-2 border-slate-50 font-bold text-slate-700 shadow-sm">
                                                        <SelectValue placeholder="-- Select --" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                                                        <SelectItem value="Cooperative">Cooperative</SelectItem>
                                                        <SelectItem value="Apprehensive">Apprehensive</SelectItem>
                                                        <SelectItem value="Uncooperative">Uncooperative</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-20 gap-y-12">
                                            <div className="space-y-3">
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Speech Problem</Label>
                                                <Input
                                                    value={formState.speech_problem || ''}
                                                    onChange={(e) => handleFieldChange('speech_problem', e.target.value)}
                                                    placeholder="Describe any speech issues..."
                                                    className="h-14 rounded-2xl bg-white border-2 border-slate-50 focus:border-[#003B73]/10 font-bold text-slate-700 shadow-sm transition-all"
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Orthodontist Consulted</Label>
                                                <Input
                                                    value={formState.orthodontist_consulted || ''}
                                                    onChange={(e) => handleFieldChange('orthodontist_consulted', e.target.value)}
                                                    placeholder="Name of the orthodontist..."
                                                    className="h-14 rounded-2xl bg-white border-2 border-slate-50 focus:border-[#003B73]/10 font-bold text-slate-700 shadow-sm transition-all"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-20 gap-y-12">
                                            <div className="space-y-3 flex-1">
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">TMJ Observations</Label>
                                                <textarea
                                                    value={formState.tmj_observations || ''}
                                                    onChange={(e) => handleFieldChange('tmj_observations', e.target.value)}
                                                    placeholder="Describe TMJ findings..."
                                                    className="w-full min-h-[100px] p-6 rounded-2xl bg-white border-2 border-slate-50 focus:border-[#003B73]/10 font-bold text-slate-700 placeholder:text-slate-200 transition-all shadow-sm outline-none resize-none"
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Tongue Size</Label>
                                                <Select value={formState.tongue_size || ''} onValueChange={(v) => handleFieldChange('tongue_size', v)}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-white border-2 border-slate-50 font-bold text-slate-700 shadow-sm">
                                                        <SelectValue placeholder="-- Select --" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                                                        <SelectItem value="Normal">Normal</SelectItem>
                                                        <SelectItem value="Macroglossia">Macroglossia (Large)</SelectItem>
                                                        <SelectItem value="Microglossia">Microglossia (Small)</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        <div className="space-y-8 pt-4">
                                            <Label className="text-[11px] font-black uppercase text-slate-500 tracking-widest pl-1">Occlusion Problems</Label>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <HistoryCheckbox id="occ_crossbite" label="Crossbite" checked={formState.occlusion_crossbite} onChange={(v: any) => handleFieldChange('occlusion_crossbite', v)} />
                                                <HistoryCheckbox id="occ_overbite" label="Overbite" checked={formState.occlusion_overbite} onChange={(v: any) => handleFieldChange('occlusion_overbite', v)} />
                                                <HistoryCheckbox id="occ_overjet" label="Overjet" checked={formState.occlusion_overjet} onChange={(v: any) => handleFieldChange('occlusion_overjet', v)} />
                                            </div>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            </Accordion>

                            {/* Bottom Status Bar matching the image */}
                            <div className="mt-12 p-6 bg-slate-50/50 rounded-[32px] border border-slate-100 flex items-center justify-between shadow-inner">
                                <div className="flex items-center gap-4 pl-4 font-bold text-emerald-500">
                                    {isSaving ? (
                                        <div className="flex items-center gap-3 animate-pulse">
                                            <Loader2 className="animate-spin text-[#00A8E8]" size={18} />
                                            <span className="text-xs font-black uppercase tracking-widest text-[#00A8E8]">Synchronizing clinical data...</span>
                                        </div>
                                    ) : hasUnsavedChanges ? (
                                        <div className="flex items-center gap-3 text-orange-500 animate-in fade-in">
                                            <AlertCircle size={18} />
                                            <span className="text-xs font-black uppercase tracking-widest">Unsaved changes detected in EHR</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-3 text-emerald-500">
                                            <CheckCircle2 size={18} />
                                            <span className="text-xs font-black uppercase tracking-widest">All changes saved to primary EHR</span>
                                        </div>
                                    )}
                                </div>
                                <Button
                                    onClick={() => updateClinicalMutation.mutate(formState)}
                                    disabled={isSaving}
                                    className="h-14 px-10 rounded-2xl bg-[#00A8E8] hover:bg-[#003B73] text-white font-black uppercase text-[10px] tracking-widest flex items-center gap-3 shadow-xl shadow-blue-100 transition-all active:scale-95"
                                >
                                    {isSaving ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Save size={16} />
                                    )}
                                    Save Record
                                </Button>
                            </div>
                        </TabsContent>

                        {/* -- Other Tab Placeholders -- */}
                        {/* -- Invoices Tab -- */}
                        <TabsContent value="invoices" className="mt-0 space-y-8 animate-in fade-in duration-500">
                            <div className="flex items-center justify-between px-2">
                                <h3 className="text-2xl font-black text-[#0A1D37] tracking-tighter uppercase">Invoices</h3>
                                <Button
                                    disabled={!activePlan}
                                    onClick={() => {
                                        api.post('/finances/invoices/create-from-plan/', { plan_id: activePlan.id })
                                            .then(() => {
                                                queryClient.invalidateQueries({ queryKey: ['patient-invoices', id] });
                                                toast.success("Invoice generated successfully from treatment plan");
                                            })
                                            .catch(() => toast.error("Failed to generate invoice"));
                                    }}
                                    className="h-12 px-8 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100 transition-all flex items-center"
                                >
                                    <Receipt size={18} /> Generate Invoice
                                </Button>
                            </div>

                            <Card className="border-0 shadow-lg shadow-gray-100/40 rounded-[32px] overflow-hidden bg-white ring-1 ring-slate-100/50">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-[#F8FAFC]/50 border-b border-slate-100 text-slate-400">
                                            <tr className="text-[10px] font-black uppercase tracking-widest">
                                                <th className="px-8 py-6 text-left">Invoice #</th>
                                                <th className="px-8 py-6 text-left">Date</th>
                                                <th className="px-8 py-6 text-left">Amount</th>
                                                <th className="px-8 py-6 text-center">Status</th>
                                                <th className="px-8 py-6 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {Array.isArray(invoices) && invoices.length > 0 ? (
                                                invoices.map((inv: any) => (
                                                    <tr key={inv.id} className="group hover:bg-slate-50/50 transition-colors">
                                                        <td className="px-8 py-6">
                                                            <span className="text-sm font-black text-[#0A1D37] tracking-tight">{inv.invoice_number || `F${new Date().getFullYear()}${String(inv.id).padStart(6, '0')
                                                                }`}</span>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <span className="text-sm font-bold text-slate-500">{inv.created ? format(new Date(inv.created), 'dd/MM/yyyy') : format(new Date(), 'dd/MM/yyyy')}</span>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <div>
                                                                <span className="text-sm font-black text-[#0A1D37]">{formatCurrency(inv.grand_total || inv.total_amount)}</span>
                                                                {inv.payments?.length > 0 && (
                                                                    <p className="text-[10px] text-emerald-600 font-bold mt-0.5">
                                                                        Paid: {formatCurrency(inv.payments.reduce((s: number, p: any) => s + parseFloat(p.amount || 0), 0))}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="px-8 py-6 text-center">
                                                            <Badge className={cn(
                                                                "font-black text-[9px] uppercase tracking-widest border-0 px-3 py-1",
                                                                inv.status?.toUpperCase() === 'PAID'
                                                                    ? "bg-emerald-50 text-emerald-600"
                                                                    : inv.status?.toUpperCase() === 'PARTIALLY_PAID'
                                                                        ? "bg-amber-50 text-amber-600"
                                                                        : "bg-slate-100 text-slate-500"
                                                            )}>
                                                                {inv.status?.toUpperCase() === 'PARTIALLY_PAID' ? 'Partial' : (inv.status || 'Pending')}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-8 py-6 text-right">
                                                            <div className="flex items-center justify-end gap-2">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    disabled={inv.status?.toUpperCase() !== 'PAID'}
                                                                    onClick={() => doPrintInvoice(inv)}
                                                                    className="h-9 w-9 rounded-xl text-slate-300 hover:text-[#00A8E8] hover:bg-blue-50 transition-all disabled:opacity-30"
                                                                >
                                                                    <Printer size={16} />
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={5} className="px-8 py-20 text-center">
                                                        <div className="flex flex-col items-center gap-3 opacity-20">
                                                            <Receipt size={48} className="text-[#00A8E8]" />
                                                            <p className="font-black text-xs uppercase tracking-[0.2em] text-[#0A1D37]">No Invoices found</p>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </Card>
                        </TabsContent>

                        {/* -- Other Tab Placeholders -- */}
                        {/* -- Payments Tab -- */}
                        <TabsContent value="payments" className="mt-0 space-y-8 animate-in fade-in duration-500">
                            <div className="flex items-center justify-between px-2">
                                <h3 className="text-2xl font-black text-[#0A1D37] tracking-tighter uppercase">Payment History</h3>
                                <Button
                                    onClick={() => setAddPaymentOpen(true)}
                                    className="h-12 px-8 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100 transition-all flex items-center"
                                >
                                    <Plus size={18} /> Add Payment
                                </Button>
                            </div>

                            <Card className="border-0 shadow-lg shadow-gray-100/40 rounded-[32px] overflow-hidden bg-white ring-1 ring-slate-100/50">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-[#F8FAFC]/50 border-b border-slate-100 text-slate-400">
                                            <tr className="text-[10px] font-black uppercase tracking-widest">
                                                <th className="px-8 py-6 text-left">Date</th>
                                                <th className="px-8 py-6 text-left">Amount</th>
                                                <th className="px-8 py-6 text-left">Method</th>
                                                <th className="px-8 py-6 text-left">Reference</th>
                                                <th className="px-8 py-6 text-right">Received By</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {Array.isArray(payments) && payments.length > 0 ? (
                                                payments.map((p: any) => (
                                                    <tr key={p.id} className="group hover:bg-slate-50/50 transition-colors">
                                                        <td className="px-8 py-6">
                                                            <span className="text-sm font-bold text-slate-500">{format(new Date(p.date), 'dd/MM/yyyy')}</span>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <span className="text-sm font-black text-emerald-600">{formatCurrency(p.amount)}</span>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <Badge variant="outline" className="font-black text-[9px] uppercase tracking-widest border-slate-100 text-slate-400 px-3">
                                                                {p.method}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                                                                {p.method === 'CASH' ? 'N/A (Cash)' : (p.transaction_id || p.reference || '—')}
                                                            </span>
                                                        </td>
                                                        <td className="px-8 py-6 text-right">
                                                            <div className="flex items-center justify-end gap-3">
                                                                <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-[10px] font-black text-[#0A1D37]">
                                                                    {(p.received_by_name?.[0] || 'U')}
                                                                </div>
                                                                <span className="text-xs font-black text-[#0A1D37] uppercase tracking-tight">{p.received_by_name || 'System User'}</span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={5} className="px-8 py-20 text-center text-slate-300 italic text-sm">No payments recorded</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </Card>
                        </TabsContent>

                        {/* -- X-Rays / Medical Images Tab -- */}
                        <TabsContent value="xrays" className="mt-0 space-y-8 animate-in fade-in duration-500">
                            <div className="flex items-center justify-between px-2">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-[#00A8E8]">
                                        <Image size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-[#0A1D37] tracking-tighter">Medical Images</h3>
                                        <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mt-0.5">X-rays, scans, and clinical photographs</p>
                                    </div>
                                </div>
                                <Button
                                    onClick={() => setAddImageOpen(true)}
                                    className="h-12 px-8 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100 transition-all flex items-center"
                                >
                                    <Plus size={18} /> Add Image
                                </Button>
                            </div>

                            {/* Image Gallery */}
                            {(Array.isArray(documents) ? documents : []).length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                    {(Array.isArray(documents) ? documents : []).map((doc: any) => (
                                        <div key={doc.id} className="group relative bg-white rounded-[24px] border border-slate-100 shadow-lg shadow-slate-100/50 overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-blue-50/50 hover:-translate-y-1">
                                            {/* Image Preview */}
                                            <div
                                                className="aspect-[4/3] bg-slate-900 cursor-pointer overflow-hidden relative"
                                                onClick={() => setLightboxImage(doc.file)}
                                            >
                                                <img
                                                    src={doc.file}
                                                    alt={doc.title || 'Medical image'}
                                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).style.display = 'none';
                                                        (e.target as HTMLImageElement).parentElement!.classList.add('flex', 'items-center', 'justify-center');
                                                        const placeholder = document.createElement('div');
                                                        placeholder.className = 'flex flex-col items-center gap-2 text-slate-500';
                                                        placeholder.innerHTML = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><span class="text-[10px] font-bold uppercase tracking-widest">Preview unavailable</span>';
                                                        (e.target as HTMLImageElement).parentElement!.appendChild(placeholder);
                                                    }}
                                                />
                                                {/* Hover overlay */}
                                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-300 flex items-center justify-center">
                                                    <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 scale-75 group-hover:scale-100 shadow-xl">
                                                        <Eye size={20} className="text-[#0A1D37]" />
                                                    </div>
                                                </div>
                                                {/* Type Badge */}
                                                <div className="absolute top-3 left-3">
                                                    <Badge className="bg-black/50 backdrop-blur-sm text-white border-0 rounded-lg px-2.5 py-1 font-black text-[8px] uppercase tracking-widest">
                                                        {doc.document_type}
                                                    </Badge>
                                                </div>
                                            </div>

                                            {/* Info */}
                                            <div className="p-5 space-y-2">
                                                <h4 className="text-sm font-black text-[#0A1D37] tracking-tight truncate">{doc.title || 'Untitled'}</h4>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                    {doc.date_taken ? format(new Date(doc.date_taken), 'dd/MM/yyyy') : (doc.created ? format(new Date(doc.created), 'dd/MM/yyyy') : '—')}
                                                </p>
                                                {doc.description && (
                                                    <p className="text-[11px] text-slate-400 font-medium truncate mt-1">{doc.description}</p>
                                                )}
                                            </div>

                                            {/* Actions */}
                                            <div className="px-5 pb-5 flex items-center gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setLightboxImage(doc.file)}
                                                    className="h-8 px-3 rounded-lg text-slate-400 hover:text-[#00A8E8] hover:bg-blue-50 font-black text-[9px] uppercase tracking-widest gap-1.5 transition-all"
                                                >
                                                    <Eye size={12} /> View
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => deleteDocumentMutation.mutate(doc.id)}
                                                    disabled={deleteDocumentMutation.isPending}
                                                    className="h-8 px-3 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 font-black text-[9px] uppercase tracking-widest gap-1.5 transition-all"
                                                >
                                                    {deleteDocumentMutation.isPending ? <Loader2 className="animate-spin" size={12} /> : <Trash2 size={12} />} Delete
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center p-24 bg-slate-50/30 rounded-[40px] border-2 border-dashed border-slate-100">
                                    <div className="w-20 h-20 rounded-[24px] bg-slate-100/50 flex items-center justify-center mb-6">
                                        <Image size={36} className="text-slate-200" />
                                    </div>
                                    <p className="font-black text-sm uppercase tracking-widest text-slate-300">No medical images</p>
                                    <p className="text-[10px] font-bold text-slate-200 mt-2 uppercase tracking-widest">Click "Add Image" to upload x-rays and clinical photos</p>
                                </div>
                            )}
                        </TabsContent>

                        {/* -- Add Image Dialog -- */}
                        <Dialog open={addImageOpen} onOpenChange={setAddImageOpen}>
                            <DialogContent className="max-w-lg rounded-[28px] border-0 shadow-2xl p-0 overflow-hidden">
                                <div className="p-8 pb-0">
                                    <DialogHeader>
                                        <DialogTitle className="text-xl font-black text-[#0A1D37] tracking-tight">Add an Image</DialogTitle>
                                        <DialogDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Upload x-rays, scans, or clinical photographs</DialogDescription>
                                    </DialogHeader>
                                </div>
                                <div className="p-8 space-y-6 max-h-[65vh] overflow-y-auto">
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Image Type</Label>
                                        <Select value={imageForm.document_type} onValueChange={(v) => setImageForm(prev => ({ ...prev, document_type: v }))}>
                                            <SelectTrigger className="h-12 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 shadow-sm">
                                                <SelectValue placeholder="Select type" />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                                                <SelectItem value="X-Ray">X-Ray</SelectItem>
                                                <SelectItem value="Panoramic">Panoramic</SelectItem>
                                                <SelectItem value="Intraoral Photo">Intraoral Photo</SelectItem>
                                                <SelectItem value="Scanner">Scanner</SelectItem>
                                                <SelectItem value="Medical Report">Medical Report</SelectItem>
                                                <SelectItem value="Lab Result">Lab Result</SelectItem>
                                                <SelectItem value="Other">Other</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Title</Label>
                                        <Input
                                            value={imageForm.title}
                                            onChange={(e) => setImageForm(prev => ({ ...prev, title: e.target.value }))}
                                            placeholder="E.g.: Periapical #36"
                                            className="h-12 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 placeholder:text-slate-300 shadow-sm"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Date Taken</Label>
                                        <Input
                                            type="date"
                                            value={imageForm.date_taken}
                                            onChange={(e) => setImageForm(prev => ({ ...prev, date_taken: e.target.value }))}
                                            className="h-12 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 shadow-sm"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Image File</Label>
                                        <div className="relative">
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/bmp"
                                                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                                                className="w-full h-12 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#00A8E8]/10 file:text-[#00A8E8] file:font-bold file:text-[10px] file:uppercase file:tracking-widest hover:file:bg-[#00A8E8]/20 transition-all text-sm font-bold text-slate-500 rounded-2xl border-2 border-slate-100 px-4 bg-white"
                                            />
                                        </div>
                                        <p className="text-[10px] font-bold text-[#00A8E8] ml-1">Accepted formats: JPEG, PNG, BMP (max 10 MB)</p>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Description</Label>
                                        <textarea
                                            value={imageForm.description}
                                            onChange={(e) => setImageForm(prev => ({ ...prev, description: e.target.value }))}
                                            placeholder="Optional notes about this image..."
                                            rows={3}
                                            className="w-full p-4 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 placeholder:text-slate-300 shadow-sm outline-none resize-none focus:border-[#00A8E8]/30 transition-all"
                                        />
                                    </div>
                                </div>
                                <div className="p-8 pt-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/50">
                                    <Button
                                        variant="ghost"
                                        onClick={() => setAddImageOpen(false)}
                                        className="h-11 px-8 rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-400 hover:text-slate-600"
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        onClick={handleImageUpload}
                                        disabled={uploadImageMutation.isPending}
                                        className="h-11 px-10 rounded-xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100 transition-all"
                                    >
                                        {uploadImageMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus size={16} />}
                                        Upload
                                    </Button>
                                </div>
                            </DialogContent>
                        </Dialog>

                        {/* -- Image Lightbox -- */}
                        {lightboxImage && (
                            <div
                                className="fixed inset-0 z-[999] bg-black/90 backdrop-blur-sm flex items-center justify-center p-8 animate-in fade-in duration-300 cursor-pointer"
                                onClick={() => setLightboxImage(null)}
                            >
                                <button
                                    onClick={() => setLightboxImage(null)}
                                    className="absolute top-6 right-6 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
                                >
                                    <X size={24} />
                                </button>
                                <img
                                    src={lightboxImage}
                                    alt="Full size preview"
                                    className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl animate-in zoom-in-95 duration-500"
                                    onClick={(e) => e.stopPropagation()}
                                />
                            </div>
                        )}

                        {/* -- Prescriptions Tab -- */}
                        <TabsContent value="prescriptions" className="mt-0 space-y-8 animate-in fade-in duration-500">
                            <div className="flex items-center justify-between px-2">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-600">
                                        <Pill size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-[#0A1D37] tracking-tighter">Prescriptions</h3>
                                        <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mt-0.5">Medication orders and dosage records</p>
                                    </div>
                                </div>
                                <Button
                                    onClick={() => setNewPrescriptionOpen(true)}
                                    className="h-12 px-8 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100 transition-all flex items-center"
                                >
                                    <Plus size={18} /> New Prescription
                                </Button>
                            </div>

                            {/* Prescription List */}
                            {(Array.isArray(prescriptions) ? prescriptions : []).length > 0 ? (
                                <div className="space-y-4">
                                    {(Array.isArray(prescriptions) ? prescriptions : []).map((rx: any) => (
                                        <div key={rx.id} className="group bg-white rounded-[24px] border border-slate-100 shadow-md shadow-slate-100/40 overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-blue-50/30 hover:-translate-y-0.5">
                                            <div className="flex items-center justify-between px-8 py-6">
                                                <div className="flex items-center gap-6">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-black text-[#0A1D37] tracking-tight">
                                                            {rx.date ? format(new Date(rx.date), 'dd/MM/yyyy') : format(new Date(rx.created), 'dd/MM/yyyy')}
                                                        </span>
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                                            Dr. {rx.doctor_name || 'Unknown'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <Badge className="bg-teal-600 text-white border-0 rounded-full font-black text-[9px] uppercase tracking-widest px-3 py-1">
                                                        {rx.items?.length || 0} medication{(rx.items?.length || 0) !== 1 ? 's' : ''}
                                                    </Badge>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => {
                                                            const printWindow = window.open('', '_blank');
                                                            if (!printWindow) return;
                                                            const rxDate_ = rx.date ? format(new Date(rx.date), 'dd/MM/yyyy') : format(new Date(rx.created), 'dd/MM/yyyy');
                                                            const patientNo = `P - ${String(patient.id).padStart(5, '0')
                                                                }`;
                                                            const clinicName = clinicSettings?.name || 'Kenya Dental Clinic';
                                                            const clinicLogo = clinicSettings?.logo;
                                                            const clinicAddress = clinicSettings?.address || 'P.O.BOX 360 - 40600';
                                                            const clinicCity = clinicSettings?.city || 'SIAYA';
                                                            const clinicPhone = clinicSettings?.phone || '(+254) 710254109';
                                                            const clinicEmail = clinicSettings?.email || 'Kenyadentclinic@gmail.com';
                                                            printWindow.document.write(`
    < html ><head><title>Prescription - ${patient.first_name} ${patient.last_name}</title>
                                                                <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
                                                                <style>
                                                                    * { margin: 0; padding: 0; box-sizing: border-box; }
                                                                    body { font-family: 'Inter', sans-serif; color: #1a1a1a; background: #f0f0f0; min-height: 100vh; }
                                                                    .page { max-width: 780px; margin: 0 auto; background: white; min-height: 100vh; position: relative; padding: 50px 60px 140px 60px; }
                                                                    .left-accent { position: absolute; top: 0; left: 0; width: 8px; height: 100%; background: linear-gradient(to bottom, #D4A843, #C49632, #B8860B); }
                                                                    .header { text-align: center; margin-bottom: 30px; }
                                                                    .logo-row { display: flex; align-items: center; justify-content: center; gap: 16px; margin-bottom: 20px; }
                                                                    .logo-icon { width: 90px; height: 90px; background: linear-gradient(135deg, #0077B6, #00A8E8); border-radius: 20px; display: flex; align-items: center; justify-content: center; color: white; font-size: 36px; font-weight: 900; overflow: hidden; margin-bottom: 8px; }
                                                                    .logo-icon img { width: 100%; height: 100%; object-fit: contain; }
                                                                    .clinic-name { font-family: 'Playfair Display', serif; font-size: 38px; color: #1e40af; letter-spacing: -1px; font-weight: 700; }
                                                                    .rx-badge { display: inline-block; background: #2C6E91; color: white; padding: 8px 32px; border-radius: 6px; font-size: 13px; font-weight: 800; letter-spacing: 3px; text-transform: uppercase; margin: 14px 0 6px 0; }
                                                                    .rx-date { color: #6B7280; font-size: 13px; font-weight: 500; }
                                                                    .patient-card { border: 1.5px solid #E5E7EB; border-radius: 12px; padding: 18px 24px; margin: 28px 0 24px 0; display: flex; align-items: center; justify-content: space-between; }
                                                                    .patient-label { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 2.5px; color: #94A3B8; margin-bottom: 4px; display: flex; align-items: center; gap: 6px; }
                                                                    .patient-label span { color: #8B5CF6; font-size: 14px; }
                                                                    .patient-name { font-size: 20px; font-weight: 900; color: #0f172a; text-transform: capitalize; }
                                                                    .patient-no { font-size: 13px; font-weight: 700; color: #64748b; }
                                                                    .rx-section { border: 1.5px solid #E5E7EB; border-radius: 12px; padding: 24px 28px; margin: 0 0 30px 0; }
                                                                    .section-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; color: #2C6E91; margin-bottom: 20px; display: flex; align-items: center; gap: 8px; }
                                                                    .rx-item { font-size: 14px; line-height: 2; color: #374151; padding: 4px 0; }
                                                                    .rx-item strong { color: #0A1D37; font-weight: 700; }
                                                                    .location-date { text-align: right; color: #6B7280; font-size: 13px; font-weight: 500; margin: 40px 0 50px 0; }
                                                                    .signature { text-align: right; margin-top: 40px; }
                                                                    .signature-line { border-top: 2px dashed #D1D5DB; display: inline-block; width: 280px; margin-bottom: 6px; }
                                                                    .signature-text { font-size: 12px; color: #9CA3AF; font-weight: 600; }
                                                                    .footer { position: fixed; bottom: 0; left: 0; right: 0; background: #2C6E91; color: white; text-align: center; padding: 14px 20px; font-size: 12px; font-weight: 500; line-height: 1.6; }
                                                                    @media print {
                                                                        body { background: white; }
                                                                        .page { max-width: 100%; padding: 30px 40px 120px 40px; box-shadow: none; }
                                                                        .footer { position: fixed; bottom: 0; }
                                                                        .no-print { display: none !important; }
                                                                    }
                                                                    .print-bar { position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%); background: white; border-radius: 40px; padding: 8px 12px; box-shadow: 0 8px 30px rgba(0,0,0,0.15); display: flex; gap: 8px; z-index: 100; }
                                                                    .print-bar button { padding: 10px 28px; border-radius: 30px; border: 1.5px solid #e5e7eb; background: white; font-weight: 700; font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: all 0.2s; }
                                                                    .print-bar button:hover { background: #f8f8f8; }
                                                                    .print-bar .btn-print { background: #2C6E91; color: white; border-color: #2C6E91; }
                                                                    .print-bar .btn-print:hover { background: #245A78; }
                                                                </style></head><body>
                                                                <div class="page">
                                                                    <div class="left-accent"></div>
                                                                    <div class="header">
                                                                        <div class="logo-row">
                                                                            <div class="logo-icon">
                                                                                ${clinicLogo ? `<img src="${clinicLogo}" alt="Logo" />` : '??'}
                                                                            </div>
                                                                            <div class="clinic-name">${clinicName}</div>
                                                                        </div>
                                                                        <div><span class="rx-badge">Prescription</span></div>
                                                                        <div class="rx-date">Date: ${rxDate_}</div>
                                                                    </div>
                                                                    <div class="patient-card">
                                                                        <div>
                                                                            <div class="patient-label"><span>??</span> PATIENT:</div>
                                                                            <div class="patient-name">${patient.first_name} ${patient.last_name}</div>
                                                                        </div>
                                                                        <div>
                                                                            <div class="patient-no">No: ${patientNo}</div>
                                                                        </div>
                                                                    </div>
                                                                    <div class="rx-section">
                                                                        <div class="section-title"><span style="color: #f97316; margin-right: 8px;">??</span> PRESCRIPTION</div>
                                                                        ${(rx.items && rx.items.length > 0) ? rx.items.map((item: any, i: number) =>
                                                                `<div class="rx-item">${i + 1}. <strong>${item.medication_name || 'Medication'}</strong> — ${item.dosage || ''} — Durée: ${item.duration || ''}${item.instructions ? ' (' + item.instructions + ')' : ''}</div>`
                                                            ).join('') : '<div class="rx-item" style="color: #9CA3AF; font-style: italic;">No medications prescribed record found.</div>'}
                                                                    </div>
                                                                    <div class="location-date">${clinicCity.toUpperCase()}, ${rxDate_}</div>
                                                                    <div class="signature">
                                                                        <div class="signature-line"></div>
                                                                        <div class="signature-text">Stamp and signature</div>
                                                                    </div>
                                                                </div>
                                                                <div class="footer">
                                                                    ${clinicAddress}, ${clinicCity.toUpperCase()}<br/>
                                                                    Tel: ${clinicPhone} | Email: ${clinicEmail}
                                                                </div>
                                                                <div class="print-bar no-print">
                                                                    <button class="btn-print" onclick="window.print()">?? Print</button>
                                                                    <button onclick="window.close()">Close</button>
                                                                </div>
                                                                </body></html >
    `);
                                                            printWindow.document.close();
                                                        }}
                                                        className="h-9 w-9 rounded-xl text-slate-300 hover:text-[#00A8E8] hover:bg-blue-50 transition-all"
                                                    >
                                                        <Printer size={16} />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => deletePrescriptionMutation.mutate(rx.id)}
                                                        disabled={deletePrescriptionMutation.isPending}
                                                        className="h-9 w-9 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all"
                                                    >
                                                        {deletePrescriptionMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />}
                                                    </Button>
                                                </div>
                                            </div>

                                            {/* Expanded Medication Details */}
                                            {rx.items && rx.items.length > 0 && (
                                                <div className="border-t border-slate-50 bg-slate-50/30">
                                                    <table className="w-full">
                                                        <thead>
                                                            <tr className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                                                                <th className="px-8 py-3 text-left">Medication</th>
                                                                <th className="px-4 py-3 text-left">Dosage</th>
                                                                <th className="px-4 py-3 text-left">Duration</th>
                                                                <th className="px-4 py-3 text-left">Instructions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-100/50">
                                                            {rx.items.map((item: any, idx: number) => (
                                                                <tr key={idx} className="hover:bg-white/50 transition-colors">
                                                                    <td className="px-8 py-4 text-sm font-bold text-[#0A1D37]">{item.medication_name}</td>
                                                                    <td className="px-4 py-4 text-xs font-bold text-slate-500">{item.dosage}</td>
                                                                    <td className="px-4 py-4 text-xs font-bold text-slate-500">{item.duration}</td>
                                                                    <td className="px-4 py-4 text-xs font-medium text-slate-400 italic">{item.instructions || '—'}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center p-24 bg-slate-50/30 rounded-[40px] border-2 border-dashed border-slate-100">
                                    <div className="w-20 h-20 rounded-[24px] bg-teal-50/50 flex items-center justify-center mb-6">
                                        <Pill size={36} className="text-slate-200" />
                                    </div>
                                    <p className="font-black text-sm uppercase tracking-widest text-slate-300">No prescriptions</p>
                                    <p className="text-[10px] font-bold text-slate-200 mt-2 uppercase tracking-widest">Click "New Prescription" to create one</p>
                                </div>
                            )}
                        </TabsContent>

                        {/* -- New Prescription Dialog -- */}
                        <Dialog open={newPrescriptionOpen} onOpenChange={(open) => {
                            setNewPrescriptionOpen(open);
                            if (!open) {
                                setRxItems([]);
                                setSelectedMed(null);
                                setMedSearch('');
                                setMedDosage('');
                                setMedDuration('');
                                setMedInstructions('');
                            }
                        }}>
                            <DialogContent className="max-w-xl rounded-[28px] border-0 shadow-2xl p-0 overflow-hidden">
                                <div className="p-8 pb-0">
                                    <DialogHeader>
                                        <DialogTitle className="text-xl font-black text-[#0A1D37] tracking-tight">New Prescription</DialogTitle>
                                        <DialogDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Issue a new medication order for this patient</DialogDescription>
                                    </DialogHeader>
                                </div>
                                <div className="p-8 space-y-6 max-h-[65vh] overflow-y-auto">
                                    {/* Date */}
                                    <div className="space-y-2">
                                        <Label className="text-[11px] font-black uppercase text-slate-600 tracking-widest">Date</Label>
                                        <Input
                                            type="date"
                                            value={rxDate}
                                            onChange={(e) => setRxDate(e.target.value)}
                                            className="h-12 rounded-2xl bg-white border-2 border-slate-100 font-bold text-slate-700 shadow-sm"
                                        />
                                    </div>

                                    {/* Medication Search */}
                                    <div className="space-y-2">
                                        <Label className="text-[11px] font-black uppercase text-slate-600 tracking-widest">Add a Medication</Label>
                                        <div className="relative" ref={medSearchRef}>
                                            <div className="relative">
                                                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                                                <Input
                                                    value={medSearch}
                                                    onChange={(e) => {
                                                        setMedSearch(e.target.value);
                                                        setShowMedDropdown(true);
                                                        setSelectedMed(null);
                                                    }}
                                                    onFocus={() => setShowMedDropdown(true)}
                                                    placeholder="Search for a medication..."
                                                    className="h-12 pl-10 rounded-2xl bg-white border-2 border-teal-200 font-bold text-slate-700 placeholder:text-slate-300 shadow-sm focus:border-teal-400 transition-all"
                                                />
                                            </div>

                                            {/* Medication Dropdown */}
                                            {showMedDropdown && medSearch.length > 0 && !selectedMed && (
                                                <div className="absolute z-50 w-full mt-1 bg-white rounded-2xl border-2 border-teal-200 shadow-2xl max-h-[240px] overflow-y-auto">
                                                    {(() => {
                                                        const meds = (Array.isArray(medications) ? medications : []).filter((m: any) =>
                                                            m.name.toLowerCase().includes(medSearch.toLowerCase()) ||
                                                            m.category?.toLowerCase().includes(medSearch.toLowerCase())
                                                        );
                                                        const grouped: Record<string, any[]> = {};
                                                        meds.forEach((m: any) => {
                                                            const cat = m.category || 'Other';
                                                            if (!grouped[cat]) grouped[cat] = [];
                                                            grouped[cat].push(m);
                                                        });
                                                        if (Object.keys(grouped).length === 0) {
                                                            return <div className="p-6 text-center text-sm font-bold text-slate-300">No medications found</div>;
                                                        }
                                                        return Object.entries(grouped).map(([cat, items]) => (
                                                            <div key={cat}>
                                                                <div className="px-4 py-2 text-[10px] font-black uppercase tracking-widest text-teal-700 bg-teal-50/50 sticky top-0">{cat}</div>
                                                                {items.map((m: any) => (
                                                                    <button
                                                                        key={m.id}
                                                                        onClick={() => {
                                                                            setSelectedMed(m);
                                                                            setMedSearch(m.name);
                                                                            setMedDosage(m.default_dosage || '');
                                                                            setMedDuration(m.default_duration || '7 days');
                                                                            setMedInstructions('');
                                                                            setShowMedDropdown(false);
                                                                        }}
                                                                        className="w-full text-left px-6 py-3 hover:bg-teal-50/50 transition-colors flex items-center gap-2"
                                                                    >
                                                                        <span className="text-sm font-bold text-[#0A1D37]">{m.name}</span>
                                                                        {m.dosage_form && <span className="text-xs text-slate-400">({m.dosage_form})</span>}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        ));
                                                    })()}
                                                </div>
                                            )}
                                        </div>

                                        {/* Selected Medication Form */}
                                        {selectedMed && (
                                            <div className="mt-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                                <h4 className="text-base font-black text-[#0A1D37] tracking-tight">
                                                    {selectedMed.name} {selectedMed.dosage_form && <span className="text-slate-400 font-bold">({selectedMed.dosage_form})</span>}
                                                </h4>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-1.5">
                                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Dosage</Label>
                                                        <Input
                                                            value={medDosage}
                                                            onChange={(e) => setMedDosage(e.target.value)}
                                                            placeholder="e.g. 1 tablet 2 times/day"
                                                            className="h-11 rounded-xl bg-white border-2 border-slate-100 font-bold text-slate-700 placeholder:text-slate-300 shadow-sm"
                                                        />
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Duration</Label>
                                                        <Input
                                                            value={medDuration}
                                                            onChange={(e) => setMedDuration(e.target.value)}
                                                            placeholder="e.g. 7 days"
                                                            className="h-11 rounded-xl bg-white border-2 border-slate-100 font-bold text-slate-700 placeholder:text-slate-300 shadow-sm"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="space-y-1.5 relative" ref={instructionRef}>
                                                    <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Instructions (optional)</Label>
                                                    <Input
                                                        value={medInstructions}
                                                        onChange={(e) => setMedInstructions(e.target.value)}
                                                        onFocus={() => setShowInstructionHints(true)}
                                                        onBlur={() => setTimeout(() => setShowInstructionHints(false), 200)}
                                                        placeholder="E.g.: Take with meals"
                                                        className="h-11 rounded-xl bg-white border-2 border-teal-100 font-bold text-slate-700 placeholder:text-slate-300 shadow-sm focus:border-teal-300 transition-all"
                                                    />
                                                    {showInstructionHints && (
                                                        <div className="absolute z-50 left-0 mt-1 bg-[#1a1a1a] text-white rounded-xl shadow-2xl py-2 min-w-[200px] animate-in fade-in duration-200">
                                                            {['take after meals', 'take before meals', 'take with food', 'at bedtime', 'on empty stomach', 'rinse and spit'].map(hint => (
                                                                <button
                                                                    key={hint}
                                                                    onMouseDown={(e) => {
                                                                        e.preventDefault();
                                                                        setMedInstructions(hint);
                                                                        setShowInstructionHints(false);
                                                                    }}
                                                                    className="w-full text-left px-4 py-2.5 hover:bg-white/10 text-sm font-medium transition-colors"
                                                                >
                                                                    {hint}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                                <Button
                                                    onClick={() => {
                                                        if (!medDosage) { toast.error('Please enter dosage'); return; }
                                                        if (!medDuration) { toast.error('Please enter duration'); return; }
                                                        setRxItems(prev => [...prev, {
                                                            medication_id: selectedMed.id,
                                                            medication_name: selectedMed.name,
                                                            dosage_form: selectedMed.dosage_form,
                                                            dosage: medDosage,
                                                            duration: medDuration,
                                                            instructions: medInstructions
                                                        }]);
                                                        setSelectedMed(null);
                                                        setMedSearch('');
                                                        setMedDosage('');
                                                        setMedDuration('');
                                                        setMedInstructions('');
                                                        toast.success('Medication added');
                                                    }}
                                                    className="w-full h-11 rounded-xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-md transition-all"
                                                >
                                                    <Plus size={16} /> Add to Prescription
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Prescribed Medications List */}
                                    <div className="rounded-2xl bg-teal-700 overflow-hidden">
                                        <div className="flex items-center justify-between px-5 py-3">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm">??</span>
                                                <span className="text-sm font-black text-white tracking-tight">Prescribed Medications</span>
                                            </div>
                                            <div className="w-6 h-6 rounded-full bg-teal-500 flex items-center justify-center text-white text-[10px] font-black">
                                                {rxItems.length}
                                            </div>
                                        </div>
                                        <div className="bg-teal-50/30 border-t border-teal-600">
                                            {rxItems.length > 0 ? (
                                                <div className="divide-y divide-teal-100/50">
                                                    {rxItems.map((item, idx) => (
                                                        <div key={idx} className="flex items-center justify-between px-5 py-3 bg-white/50">
                                                            <div className="flex-1">
                                                                <span className="text-sm font-bold text-[#0A1D37]">{item.medication_name}</span>
                                                                {item.dosage_form && <span className="text-xs text-slate-400 ml-1.5">({item.dosage_form})</span>}
                                                                <div className="text-[10px] font-bold text-slate-400 mt-0.5">
                                                                    {item.dosage} &bull; {item.duration}{item.instructions ? ` — ${item.instructions} ` : ''}
                                                                </div>
                                                            </div>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => setRxItems(prev => prev.filter((_, i) => i !== idx))}
                                                                className="h-7 w-7 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50"
                                                            >
                                                                <X size={14} />
                                                            </Button>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="px-5 py-6 text-center">
                                                    <p className="text-sm font-bold text-slate-400 italic">No medications added</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Footer */}
                                <div className="p-8 pt-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/50">
                                    <Button
                                        variant="ghost"
                                        onClick={() => setNewPrescriptionOpen(false)}
                                        className="h-11 px-8 rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-400 hover:text-slate-600"
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        onClick={() => {
                                            if (rxItems.length === 0) { toast.error('Please add at least one medication'); return; }
                                            createPrescriptionMutation.mutate({ date: rxDate, items: rxItems });
                                        }}
                                        disabled={createPrescriptionMutation.isPending}
                                        className="h-11 px-10 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-rose-100 transition-all"
                                    >
                                        {createPrescriptionMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={16} />}
                                        Save Prescription
                                    </Button>
                                </div>
                            </DialogContent>
                        </Dialog>

                        {/* -- Appointments Tab -- */}
                        <TabsContent value="appointments" className="mt-0 space-y-8 animate-in fade-in duration-500">
                            <div className="flex items-center justify-between px-2">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-[#00A8E8]">
                                        <Calendar size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-[#0A1D37] tracking-tighter uppercase">Appointment History</h3>
                                        <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mt-0.5">Timeline of clinical sessions</p>
                                    </div>
                                </div>
                                <Button
                                    onClick={() => setAddAppointmentOpen(true)}
                                    className="h-12 px-8 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100 transition-all flex items-center"
                                >
                                    <Plus size={18} /> New Appointment
                                </Button>
                            </div>

                            <Card className="border-0 shadow-lg shadow-gray-100/40 rounded-[32px] overflow-hidden bg-white ring-1 ring-slate-100/50">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-[#F8FAFC]/50 border-b border-slate-100 text-slate-400">
                                            <tr className="text-[10px] font-black uppercase tracking-widest">
                                                <th className="px-8 py-6 text-left">Date</th>
                                                <th className="px-8 py-6 text-left">Time</th>
                                                <th className="px-8 py-6 text-left">Reason</th>
                                                <th className="px-8 py-6 text-left">Practitioner</th>
                                                <th className="px-8 py-6 text-center">Status</th>
                                                <th className="px-8 py-6 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {Array.isArray(appointments) && appointments.length > 0 ? (
                                                appointments.map((appt: any) => (
                                                    <tr key={appt.id} className="group hover:bg-slate-50/50 transition-colors">
                                                        <td className="px-8 py-6">
                                                            <span className="text-sm font-black text-[#0A1D37] tracking-tight">{format(new Date(appt.start_time), 'dd/MM/yyyy')}</span>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <span className="text-sm font-bold text-slate-500">{format(new Date(appt.start_time), 'HH:mm')}</span>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <span className="text-sm font-bold text-slate-400 capitalize">{appt.reason || '—'}</span>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-[10px] font-black text-[#0A1D37]">
                                                                    {(appt.dentist_name?.[0] || 'D')}
                                                                </div>
                                                                <span className="text-xs font-black text-[#0A1D37] uppercase tracking-tight">{appt.dentist_name || 'Dr. Dentist'}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-8 py-6 text-center">
                                                            <Badge className={cn(
                                                                "font-black text-[9px] uppercase tracking-widest border-0 px-3 py-1",
                                                                appt.status === 'COMPLETED' ? "bg-emerald-50 text-emerald-600" :
                                                                    appt.status === 'CANCELLED' ? "bg-rose-50 text-rose-500" :
                                                                        "bg-blue-50 text-[#00A8E8]"
                                                            )}>
                                                                {appt.status}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-8 py-6 text-right">
                                                            <Button
                                                                variant="ghost" size="icon"
                                                                onClick={() => {
                                                                    if (confirm('Are you sure you want to remove this appointment?')) {
                                                                        api.delete(`/appointments/${appt.id}/`)
                                                                            .then(() => {
                                                                                queryClient.invalidateQueries({ queryKey: ['patient-appointments', id] });
                                                                                toast.success("Appointment removed");
                                                                            })
                                                                            .catch(() => toast.error("Failed to remove appointment"));
                                                                    }
                                                                }}
                                                                className="h-9 w-9 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all"
                                                            >
                                                                <Trash2 size={16} />
                                                            </Button>
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={6} className="px-8 py-20 text-center text-slate-300 italic text-sm">No appointment history found</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </Card>
                        </TabsContent>

                        <TabsContent value="insurance" className="mt-0 space-y-8 animate-in fade-in duration-500">
                            <div className="flex items-center justify-between px-2">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-[#00A8E8]">
                                        <Shield size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-[#0A1D37] tracking-tighter">Care Sheet</h3>
                                        <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mt-0.5">Insurance Coverage documentation</p>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <Button
                                        className="h-12 px-8 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100 transition-all flex items-center"
                                    >
                                        <Activity size={18} /> Generate Sheet
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => doPrintInsurance()}
                                        className="h-12 px-6 rounded-2xl border-slate-200 bg-white hover:bg-slate-50 transition-all font-black text-[10px] uppercase tracking-widest flex items-center gap-2"
                                    >
                                        <Printer size={18} /> Print
                                    </Button>
                                    <Button
                                        variant="outline"
                                        disabled={isGeneratingPDF}
                                        onClick={handleDownloadPDF}
                                        className="h-12 px-6 rounded-2xl border-slate-200 bg-white hover:bg-slate-50 transition-all font-black text-[10px] uppercase tracking-widest flex items-center gap-2"
                                    >
                                        {isGeneratingPDF ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                                        {isGeneratingPDF ? 'Generating...' : 'Download PDF'}
                                    </Button>
                                </div>
                            </div>

                            <div id="care-sheet-container" className="bg-white p-12 rounded-[40px] border border-slate-100 shadow-xl overflow-hidden shadow-slate-200/40">
                                <div className="max-w-[900px] mx-auto space-y-1">
                                    {/* Care Sheet Document Header */}
                                    <div className="border-[3px] border-[#0A1D37] grid grid-cols-12 overflow-hidden">
                                        <div className="col-span-3 border-r-[3px] border-[#0A1D37] p-4 flex items-center justify-center">
                                            {clinicSettings?.logo ? (
                                                <img src={clinicSettings.logo} alt="Logo" className="w-24 h-24 object-contain" />
                                            ) : (
                                                <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center">
                                                    <Shield size={40} className="text-[#00A8E8]" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="col-span-6 border-r-[3px] border-[#0A1D37] p-8 text-center flex flex-col justify-center">
                                            <h2 className="text-2xl font-black text-[#0A1D37] tracking-tight uppercase leading-none">
                                                {clinicSettings?.name || 'KENYA DENTAL CLINIC'}
                                            </h2>
                                            <p className="text-sm font-black text-slate-500 mt-2">Health Coverage Sheet</p>
                                            <span className="text-[10px] uppercase font-bold text-slate-300 tracking-widest mt-1">Republic of Kenya</span>
                                        </div>
                                        <div className="col-span-3 p-4 flex flex-col justify-center items-center bg-slate-50/50">
                                            <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-1">Patient NO.</span>
                                            <div className="px-6 py-2 bg-white border-2 border-[#0A1D37] rounded-lg font-black text-sm text-[#0A1D37]">
                                                P-{String(patient.id).padStart(5, '0')}
                                            </div>
                                        </div>
                                    </div>

                                    {/* I. PATIENT IDENTIFICATION */}
                                    <div className="border-x-[3px] border-b-[3px] border-[#0A1D37]">
                                        <div className="bg-[#0A1D37] px-4 py-1.5">
                                            <h4 className="text-[10px] font-black text-white uppercase tracking-widest">I. PATIENT IDENTIFICATION</h4>
                                        </div>
                                        <div className="grid grid-cols-12 divide-x-[3px] divide-slate-100">
                                            <div className="col-span-6 p-4 space-y-4">
                                                <div className="flex items-end gap-3">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter whitespace-nowrap mb-0.5">Last Name & First Name :</span>
                                                    <div className="flex-1 border-b-[1.5px] border-slate-200 pb-1 font-black text-sm text-[#0A1D37] uppercase">
                                                        {patient.last_name} {patient.first_name}
                                                    </div>
                                                </div>
                                                <div className="flex items-end gap-3">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter whitespace-nowrap mb-0.5">Date of Birth :</span>
                                                    <div className="flex-1 border-b-[1.5px] border-slate-200 pb-1 font-black text-sm text-[#0A1D37]">
                                                        {patient.date_of_birth ? format(new Date(patient.date_of_birth), 'dd/MM/yyyy') : '—'}
                                                    </div>
                                                </div>
                                                <div className="flex items-end gap-3">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter whitespace-nowrap mb-0.5">Address :</span>
                                                    <div className="flex-1 border-b-[1.5px] border-slate-200 pb-1 font-black text-sm text-[#0A1D37] uppercase truncate">
                                                        {patient.residence || '—'}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="col-span-6 p-4 flex flex-col justify-start gap-4">
                                                <div className="flex items-end gap-3 pt-4">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter whitespace-nowrap mb-0.5">ID Card :</span>
                                                    <div className="flex-1 border-b-[1.5px] border-slate-200 pb-1 font-black text-sm text-[#0A1D37]">
                                                        {patient.id_number || '—'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* II. PRACTITIONER IDENTIFICATION */}
                                    <div className="border-x-[3px] border-b-[3px] border-[#0A1D37]">
                                        <div className="bg-[#0A1D37] px-4 py-1.5">
                                            <h4 className="text-[10px] font-black text-white uppercase tracking-widest">II. PRACTITIONER IDENTIFICATION</h4>
                                        </div>
                                        <div className="p-4 space-y-4">
                                            <div className="grid grid-cols-2 gap-x-12 gap-y-4">
                                                <div className="flex items-end gap-3">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter whitespace-nowrap mb-0.5">Clinic Name :</span>
                                                    <div className="flex-1 border-b-[1.5px] border-slate-200 pb-1 font-black text-sm text-[#0A1D37] uppercase">
                                                        {clinicSettings?.name || 'KENYA DENTAL CLINIC'}
                                                    </div>
                                                </div>
                                                <div className="flex items-end gap-3">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter whitespace-nowrap mb-0.5">Specialty :</span>
                                                    <div className="flex-1 border-b-[1.5px] border-slate-200 pb-1 font-black text-sm text-[#0A1D37] uppercase">
                                                        Dental Surgeon
                                                    </div>
                                                </div>
                                                <div className="flex items-end gap-3">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter whitespace-nowrap mb-0.5">Clinic Address :</span>
                                                    <div className="flex-1 border-b-[1.5px] border-slate-200 pb-1 font-black text-sm text-[#0A1D37] uppercase">
                                                        {clinicSettings?.address || 'P.O.BOX 360 - 40600 - SIAYA'}
                                                    </div>
                                                </div>
                                                <div className="flex items-end gap-3">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter whitespace-nowrap mb-0.5">Phone :</span>
                                                    <div className="flex-1 border-b-[1.5px] border-slate-200 pb-1 font-black text-sm text-[#0A1D37]">
                                                        {clinicSettings?.phone || '(+254) 710254109'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* III. PROCEDURES PERFORMED */}
                                    <div className="border-x-[3px] border-b-[3px] border-[#0A1D37]">
                                        <div className="bg-[#0A1D37] px-4 py-1.5">
                                            <h4 className="text-[10px] font-black text-white uppercase tracking-widest">III. PROCEDURES PERFORMED</h4>
                                        </div>
                                        <div className="overflow-hidden">
                                            <table className="w-full border-collapse">
                                                <thead className="border-b-[2px] border-[#0A1D37] bg-slate-50/50">
                                                    <tr className="text-[9px] font-black text-slate-500 uppercase tracking-widest divide-x-[2px] divide-[#0A1D37]">
                                                        <th className="px-4 py-3 text-center w-28">Date</th>
                                                        <th className="px-4 py-3 text-center w-16">Tooth #</th>
                                                        <th className="px-4 py-3 text-center w-24">Procedure Code</th>
                                                        <th className="px-4 py-3 text-left">Procedure Description</th>
                                                        <th className="px-4 py-3 text-center w-12">Rat.</th>
                                                        <th className="px-4 py-3 text-right w-32">Amount (Ksh)</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y-[1.5px] divide-slate-100 font-bold text-[#0A1D37] uppercase">
                                                    {allPlanItems.length > 0 ? (
                                                        allPlanItems.map((item: any, idx: number) => (
                                                            <tr key={idx} className="divide-x-[2px] divide-[#0A1D37]">
                                                                <td className="px-4 py-2.5 text-center text-xs">{item.created || item.plan_created ? format(new Date(item.created || item.plan_created), 'dd/MM/yyyy') : '—'}</td>
                                                                <td className="px-4 py-2.5 text-center text-xs">{item.tooth_number || '—'}</td>
                                                                <td className="px-4 py-2.5 text-center text-[11px] font-mono">{item.procedure_code || '—'}</td>
                                                                <td className="px-4 py-2.5 text-[11px] tracking-tight">{item.procedure_name}</td>
                                                                <td className="px-4 py-2.5 text-center"></td>
                                                                <td className="px-4 py-2.5 text-right font-black text-xs">{(item.cost || 0).toLocaleString()}</td>
                                                            </tr>
                                                        ))
                                                    ) : (
                                                        <tr className="divide-x-[2px] divide-[#0A1D37]">
                                                            <td className="px-4 py-12 text-center text-slate-200 italic" colSpan={6}>No procedures recorded for this coverage period</td>
                                                        </tr>
                                                    )}
                                                    {/* Empty rows for layout */}
                                                    {[...Array(Math.max(0, 8 - allPlanItems.length))].map((_, i) => (
                                                        <tr key={`empty-${i}`} className="divide-x-[2px] divide-[#0A1D37] h-9">
                                                            <td className="px-4 py-2.5"></td>
                                                            <td className="px-4 py-2.5"></td>
                                                            <td className="px-4 py-2.5"></td>
                                                            <td className="px-4 py-2.5"></td>
                                                            <td className="px-4 py-2.5"></td>
                                                            <td className="px-4 py-2.5"></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Footer Section: Chart and Totals */}
                                    <div className="border-x-[3px] border-b-[3px] border-[#0A1D37] grid grid-cols-12 overflow-hidden">
                                        <div className="col-span-8 p-6 border-r-[3px] border-[#0A1D37]">
                                            <h5 className="text-[9px] font-black text-[#0A1D37] uppercase tracking-widest mb-4">DENTAL CHART (darken treated teeth)</h5>
                                            <div className="flex flex-col gap-1.5 items-center">
                                                <div className="flex gap-4">
                                                    <div className="flex gap-0.5">
                                                        {[18, 17, 16, 15, 14, 13, 12, 11].map(t => {
                                                            const isTreated = allPlanItems.some((i: any) => (i.tooth_number || '').split(',').map((s: string) => s.trim()).includes(String(t)));
                                                            return (
                                                                <div key={t} className={cn(
                                                                    "w-6 h-6 border border-[#0A1D37] flex items-center justify-center text-[9px] font-black",
                                                                    isTreated ? "bg-[#0A1D37] text-white shadow-sm" : "bg-white text-[#0A1D37]"
                                                                )}>
                                                                    {t}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                    <div className="flex gap-0.5">
                                                        {[21, 22, 23, 24, 25, 26, 27, 28].map(t => {
                                                            const isTreated = allPlanItems.some((i: any) => (i.tooth_number || '').split(',').map((s: string) => s.trim()).includes(String(t)));
                                                            return (
                                                                <div key={t} className={cn(
                                                                    "w-6 h-6 border border-[#0A1D37] flex items-center justify-center text-[9px] font-black",
                                                                    isTreated ? "bg-[#0A1D37] text-white shadow-sm" : "bg-white text-[#0A1D37]"
                                                                )}>
                                                                    {t}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                                <div className="flex gap-4">
                                                    <div className="flex gap-0.5">
                                                        {[48, 47, 46, 45, 44, 43, 42, 41].map(t => {
                                                            const isTreated = allPlanItems.some((i: any) => (i.tooth_number || '').split(',').map((s: string) => s.trim()).includes(String(t)));
                                                            return (
                                                                <div key={t} className={cn(
                                                                    "w-6 h-6 border border-[#0A1D37] flex items-center justify-center text-[9px] font-black",
                                                                    isTreated ? "bg-[#0A1D37] text-white shadow-sm" : "bg-white text-[#0A1D37]"
                                                                )}>
                                                                    {t}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                    <div className="flex gap-0.5">
                                                        {[31, 32, 33, 34, 35, 36, 37, 38].map(t => {
                                                            const isTreated = allPlanItems.some((i: any) => (i.tooth_number || '').split(',').map((s: string) => s.trim()).includes(String(t)));
                                                            return (
                                                                <div key={t} className={cn(
                                                                    "w-6 h-6 border border-[#0A1D37] flex items-center justify-center text-[9px] font-black",
                                                                    isTreated ? "bg-[#0A1D37] text-white shadow-sm" : "bg-white text-[#0A1D37]"
                                                                )}>
                                                                    {t}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-span-4 flex flex-col divide-y-[3px] divide-[#0A1D37]">
                                            <div className="flex-1 p-6 space-y-4">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[11px] font-black uppercase text-[#0A1D37] tracking-wider">Total Fees :</span>
                                                    <div className="w-32 pb-1 border-b-2 border-[#0A1D37] text-right font-black text-sm text-[#0A1D37]">
                                                        {totalPlannedCost.toLocaleString()} Ksh
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[11px] font-black uppercase text-[#0A1D37] tracking-wider">Amount Paid :</span>
                                                    <div className="w-32 pb-1 border-b-2 border-[#0A1D37] text-right font-black text-sm text-[#0A1D37]">
                                                        {(financialSummary.received || 0).toLocaleString()} Ksh
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Signature Section */}
                                    <div className="border-x-[3px] border-b-[3px] border-[#0A1D37] grid grid-cols-2 divide-x-[3px] divide-[#0A1D37]">
                                        <div className="p-8 space-y-6">
                                            <div className="space-y-4">
                                                <h5 className="text-[10px] font-black text-[#0A1D37] uppercase tracking-widest">Practitioner Stamp & Signature</h5>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Date: {format(new Date(), 'dd/MM/yyyy')}</p>
                                            </div>
                                            <div className="h-24 w-full bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-100"></div>
                                        </div>
                                        <div className="p-8 space-y-6">
                                            <div className="space-y-4">
                                                <h5 className="text-[10px] font-black text-[#0A1D37] uppercase tracking-widest">Patient's Signature</h5>
                                                <p className="text-[10px] text-slate-400 font-bold leading-relaxed italic">I, the undersigned, certify the accuracy of the information provided on this sheet.</p>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight pt-2">Date: _____/_____/_________</p>
                                            </div>
                                            <div className="pt-12">
                                                <div className="w-full border-t-[2px] border-slate-200"></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="sms" className="mt-0 animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
                            <div className="max-w-xl mx-auto py-10">
                                <Card className="overflow-hidden border-0 shadow-2xl rounded-[32px] bg-white ring-1 ring-slate-100/50">
                                    {/* Header Section */}
                                    <div className="bg-gradient-to-br from-[#25D366] to-[#128C7E] p-10 text-center text-white relative">
                                        <div className="absolute top-0 right-0 p-8 opacity-10">
                                            <MessageCircle size={120} strokeWidth={1} />
                                        </div>
                                        <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center mx-auto mb-6 backdrop-blur-md">
                                            <MessageCircle size={40} className="fill-white" />
                                        </div>
                                        <h3 className="text-3xl font-black tracking-tighter mb-2">Send a message</h3>
                                        <p className="text-white/70 font-bold text-xs uppercase tracking-widest">Communicate with your patient via WhatsApp</p>
                                    </div>

                                    <div className="p-10 space-y-10">
                                        {/* Patient Context */}
                                        <div className="flex items-center gap-6 p-6 bg-slate-50/50 rounded-3xl border border-slate-100 transition-all hover:bg-white hover:shadow-lg hover:shadow-slate-100/50">
                                            <div className="w-16 h-16 rounded-2xl bg-[#00A8E8]/10 flex items-center justify-center text-[#00A8E8] font-black text-xl">
                                                {patient?.first_name?.[0]}{patient?.last_name?.[0]}
                                            </div>
                                            <div>
                                                <h4 className="font-black text-xl text-[#0A1D37] tracking-tight">{patient?.first_name} {patient?.last_name}</h4>
                                                <p className="font-bold text-[#25D366] text-sm mt-0.5">{patient?.phone_number || 'No phone recorded'}</p>
                                            </div>
                                        </div>

                                        {/* Quick Templates */}
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Zap size={14} className="text-amber-400" />
                                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Quick messages</Label>
                                            </div>
                                            <div className="grid grid-cols-2 gap-3">
                                                {[
                                                    { id: 'reminder', label: 'Appointment reminder', icon: <Calendar size={14} />, text: `Hello *${patient?.first_name}*, this is a reminder for your dental appointment at *${clinicSettings?.name || 'Kenya Dental Clinic'}* on ________ at ________. Looking forward to seeing you.` },
                                                    { id: 'confirm', label: 'Confirmation', icon: <CheckCircle2 size={14} />, text: `Dear *${patient?.first_name}*, your appointment at *${clinicSettings?.name || 'Kenya Dental Clinic'}* has been confirmed. See you soon!` },
                                                    { id: 'thanks', label: 'Thank you', icon: <Heart size={14} />, text: `Thank you for your visit to *${clinicSettings?.name || 'Kenya Dental Clinic'}*, *${patient?.first_name}*. Do not hesitate to contact us if you have any questions. See you soon!` },
                                                    { id: 'payment', label: 'Payment reminder', icon: <Activity size={14} />, text: `Hello *${patient?.first_name}*, this is a friendly reminder regarding your outstanding balance of ________ at *${clinicSettings?.name || 'Kenya Dental Clinic'}*. Thank you.` },
                                                    { id: 'cancel', label: 'Cancellation', icon: <XCircle size={14} />, text: `Dear *${patient?.first_name}*, your appointment at *${clinicSettings?.name || 'Kenya Dental Clinic'}* has been cancelled as per your request.` },
                                                    { id: 'custom', label: 'Custom', icon: <MessageCircle size={14} />, text: '' },
                                                ].map((t) => (
                                                    <button
                                                        key={t.id}
                                                        onClick={() => setSmsMessage(t.text)}
                                                        className={cn(
                                                            "flex items-center gap-3 p-4 rounded-2xl transition-all border font-bold text-[11px] uppercase tracking-tighter text-left group",
                                                            smsMessage === t.text
                                                                ? "bg-[#25D366] border-[#25D366] text-white shadow-lg shadow-green-100"
                                                                : "bg-slate-50 border-slate-100 text-slate-500 hover:border-slate-200 hover:bg-white"
                                                        )}
                                                    >
                                                        <span className={cn(smsMessage === t.text ? "text-white" : "text-[#25D366] group-hover:scale-110 transition-transform")}>
                                                            {t.icon}
                                                        </span>
                                                        {t.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Message Textarea */}
                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between pl-1">
                                                <div className="flex items-center gap-2">
                                                    <MessageCircle size={14} className="text-[#00A8E8]" />
                                                    <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Your message</Label>
                                                </div>
                                                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{smsMessage.length} characters</span>
                                            </div>
                                            <textarea
                                                className="w-full min-h-[160px] p-6 rounded-[24px] bg-[#F8FAFC] border-2 border-slate-100 focus:border-[#25D366] focus:bg-white outline-none transition-all font-bold text-sm text-[#0A1D37] leading-relaxed resize-none shadow-inner"
                                                placeholder="Type your message here..."
                                                value={smsMessage}
                                                onChange={(e) => setSmsMessage(e.target.value)}
                                            />
                                        </div>

                                        <Button
                                            disabled={!patient?.phone_number || !smsMessage}
                                            onClick={() => {
                                                let phone = (patient?.phone_number || '').replace(/\D/g, '');
                                                // Handle Kenyan numbers (start with 07 or 01)
                                                if (phone.startsWith('0')) {
                                                    phone = '254' + phone.substring(1);
                                                }
                                                // If it starts with 7 or 1 (likely missing 0 or 254), assume 254
                                                else if (phone.length === 9 && (phone.startsWith('7') || phone.startsWith('1'))) {
                                                    phone = '254' + phone;
                                                }
                                                window.open(`https://wa.me/${phone}?text=${encodeURIComponent(smsMessage)}`, '_blank');
                                            }}
                                            className="w-full h-16 rounded-[24px] bg-[#25D366] hover:bg-[#1ebd59] text-white font-black text-xs uppercase tracking-widest gap-3 shadow-xl shadow-green-100 transition-all active:scale-95 group"
                                        >
                                            <MessageCircle size={20} className="group-hover:rotate-12 transition-transform" />
                                            Send via WhatsApp
                                        </Button>
                                    </div>
                                </Card>
                            </div>
                        </TabsContent>
                    </div>
                </Tabs >
            </Card>

            <MedicalRecordDialog
                isOpen={medicalDialogOpen}
                onOpenChange={setMedicalDialogOpen}
                patient={patient}
                clinicalRecord={clinicalRecord || {}}
            />

            <AddPaymentDialog
                open={addPaymentOpen}
                onOpenChange={setAddPaymentOpen}
                patientId={id!}
                invoices={Array.isArray(invoices) ? invoices : (invoices?.results || [])}
            />

            <AddProcedureDialog
                open={addProcedureOpen}
                onOpenChange={(open) => {
                    setAddProcedureOpen(open);
                    if (!open) setEditingPlanItem(null);
                }}
                patientId={id!}
                initialTeeth={selectedTeeth}
                dentalHistory={Array.isArray(dentalCharts) ? dentalCharts : (dentalCharts?.results || [])}
                editingItem={editingPlanItem}
            />

            <AddConditionDialog
                open={addConditionOpen}
                onOpenChange={(open) => {
                    setAddConditionOpen(open);
                    if (!open) setEditingCondition(null);
                }}
                patientId={id!}
                initialTooth={selectedTeeth[0]}
                editingItem={editingCondition}
            />

            <AddAppointmentDialog
                open={addAppointmentOpen}
                onOpenChange={setAddAppointmentOpen}
                patientId={id!}
                patientName={`${patient?.first_name} ${patient?.last_name}`}
            />
        </div>
    );
};

export default PatientDetailPage;
