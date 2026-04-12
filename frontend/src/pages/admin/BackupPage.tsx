import React from 'react'
import { Save, Download, ShieldCheck, Database, History, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import api from '@/api/axios'
import { toast } from 'sonner'
import { format } from 'date-fns'

const BackupPage = () => {
    const [isExporting, setIsExporting] = React.useState(false)

    const handleFullBackup = async () => {
        setIsExporting(true)
        toast.loading('Preparing full database backup...', { id: 'backup-toast' })

        try {
            const response = await api.get('/core/backup/export-all/', {
                responseType: 'blob'
            })

            // Create a link to download the blob
            const url = window.URL.createObjectURL(new Blob([response.data]))
            const link = document.createElement('a')
            link.href = url
            const timestamp = format(new Date(), 'yyyyMMdd_HHmm')
            link.setAttribute('download', `smartdental_backup_${timestamp}.zip`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)

            toast.success('Backup downloaded successfully', { id: 'backup-toast' })
        } catch (error) {
            console.error('Backup failed:', error)
            toast.error('Failed to generate backup. Please check your permissions.', { id: 'backup-toast' })
        } finally {
            setIsExporting(false)
        }
    }

    return (
        <div className="p-8 space-y-8 animate-in fade-in duration-500 bg-[#F8FAFC] min-h-screen">
            <div className="flex flex-col gap-1">
                <h1 className="text-3xl font-black text-[#0A1B39] tracking-tight">System Backup</h1>
                <p className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em]">Data Integrity • Business Continuity</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Action Card */}
                <Card className="lg:col-span-2 border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-[40px] overflow-hidden bg-white">
                    <CardHeader className="p-10 pb-6 bg-[#00A8E8]/5 border-b border-blue-50">
                        <div className="flex items-center gap-5">
                            <div className="w-16 h-16 rounded-2xl bg-white border border-blue-100 flex items-center justify-center text-[#00A8E8] shadow-lg shadow-blue-500/10">
                                <Database size={32} />
                            </div>
                            <div>
                                <CardTitle className="text-2xl font-black text-[#0A1B39]">Full Database Export</CardTitle>
                                <CardDescription className="text-sm font-bold text-gray-400 mt-1">Export all patients, clinical records, and financial transactions into a secure archive.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-10 space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-100 space-y-3">
                                <div className="flex items-center gap-2 text-[#0A1B39] font-bold">
                                    <ShieldCheck size={18} className="text-emerald-500" />
                                    <span>Encrypted Archive</span>
                                </div>
                                <p className="text-xs text-gray-500 font-medium leading-relaxed">System generates a compressed ZIP archive containing individual JSON snapshots of every database table.</p>
                            </div>
                            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-100 space-y-3">
                                <div className="flex items-center gap-2 text-[#0A1B39] font-bold">
                                    <History size={18} className="text-[#00A8E8]" />
                                    <span>Point-in-Time</span>
                                </div>
                                <p className="text-xs text-gray-500 font-medium leading-relaxed">Capture the exact state of your clinic records as of {format(new Date(), 'HH:mm dd MMM yyyy')}.</p>
                            </div>
                        </div>

                        <div className="bg-amber-50 border border-amber-100 rounded-3xl p-6 flex gap-4 text-amber-700">
                            <AlertCircle className="shrink-0 mt-0.5" size={20} />
                            <div className="space-y-1">
                                <p className="font-black text-[11px] uppercase tracking-widest">Security Warning</p>
                                <p className="text-xs font-medium leading-relaxed opacity-80">This export contains sensitive patient health information (PHI) and financial data. Ensure the downloaded file is stored in a secure, encrypted location complying with healthcare data regulations.</p>
                            </div>
                        </div>

                        <div className="pt-4">
                            <Button
                                onClick={handleFullBackup}
                                disabled={isExporting}
                                className="h-16 px-12 rounded-[24px] bg-[#0A1B39] hover:bg-[#1E293B] text-white font-black text-sm tracking-widest uppercase shadow-2xl shadow-slate-200 transition-all active:scale-95 flex items-center gap-4 group"
                            >
                                {isExporting ? (
                                    <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <Download size={20} className="group-hover:-translate-y-1 transition-transform" />
                                )}
                                <span>{isExporting ? 'Generating ZIP...' : 'Generate Full Backup'}</span>
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Info Sidebar */}
                <div className="space-y-6">
                    <Card className="border-0 shadow-sm rounded-[32px] bg-[#0A1B39] text-white overflow-hidden">
                        <CardContent className="p-8 space-y-6">
                            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
                                <Save size={24} className="text-[#00A8E8]" />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-lg font-black">Automated Backups</h3>
                                <p className="text-xs text-white/60 leading-relaxed font-medium">SmartDental performs daily cloud snapshots at 02:00 AM UTC. Manual exports are recommended before major system updates.</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-0 shadow-sm rounded-[32px] bg-white border border-gray-100">
                        <CardHeader className="p-8 pb-4">
                            <CardTitle className="text-sm font-black uppercase tracking-widest text-[#0A1B39]">Included Modules</CardTitle>
                        </CardHeader>
                        <CardContent className="p-8 pt-0">
                            <div className="space-y-4">
                                {[
                                    'Patient Master Records',
                                    'Clinical Case Histories',
                                    'Full Invoice Ledger',
                                    'Transaction History',
                                    'Staff & Role Definitions',
                                    'Clinic System Settings'
                                ].map((item, idx) => (
                                    <div key={idx} className="flex items-center gap-3 text-xs font-bold text-gray-500">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                        {item}
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}

export default BackupPage
