import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AlertTriangle, Loader2, User, Lock, ArrowRight, CheckCircle2, Mail, ShieldCheck, KeyRound } from 'lucide-react'
import api from '@/api/axios'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const LoginPage = () => {
    const navigate = useNavigate()
    const { login } = useAuthStore()
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [rememberMe, setRememberMe] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    // Branding State
    const [clinicName, setClinicName] = useState('SmileFlow')
    const [clinicSlogan, setClinicSlogan] = useState('Dental Practice Management')
    const [clinicLogo, setClinicLogo] = useState<string | null>(null)

    // Forgot Password Flow State
    const [step, setStep] = useState<'login' | 'forgot-request' | 'forgot-verify' | 'forgot-reset'>('login')
    const [resetEmail, setResetEmail] = useState('')
    const [resetCode, setResetCode] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    useEffect(() => {
        // Fetch clinic settings for branding
        const fetchClinic = async () => {
            try {
                const res = await api.get('core/clinic-settings/current/');
                if (res.data?.name) setClinicName(res.data.name);
                if (res.data?.logo) setClinicLogo(res.data.logo);
            } catch (err) {
                console.error("Failed to fetch clinic branding", err);
            }
        };
        fetchClinic();

        // Implement Remember Me pre-fill
        const savedUser = localStorage.getItem('remembered_username');
        if (savedUser) {
            setUsername(savedUser);
            setRememberMe(true);
        }
    }, []);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const response = await api.post('core/token/', { username, password })
            const { access } = response.data

            if (rememberMe) {
                localStorage.setItem('remembered_username', username);
            } else {
                localStorage.removeItem('remembered_username');
            }

            let userProfile = {
                id: 1,
                username: username,
                email: '',
                role: 'SUPER_ADMIN',
                first_name: username,
                last_name: '',
            }

            try {
                const meRes = await api.get('core/users/me/', {
                    headers: { Authorization: `Bearer ${access}` }
                });
                const me = meRes.data;
                if (me) {
                    userProfile = {
                        id: me.id,
                        username: me.username,
                        email: me.email || '',
                        role: me.role || 'SUPER_ADMIN',
                        first_name: me.first_name || me.username,
                        last_name: me.last_name || '',
                        role_data: me.role_data
                    };
                }
            } catch (_) { }

            login(userProfile, access)
            navigate('/')
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Invalid credentials.')
        } finally {
            setLoading(false)
        }
    }

    const handleRequestReset = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')
        try {
            await api.post('core/auth-reset/request-reset/', { email: resetEmail });
            setStep('forgot-verify');
            toast.success("Verification code sent to your email");
        } catch (err: any) {
            setError(err.response?.data?.error || "Failed to send reset code");
        } finally {
            setLoading(false)
        }
    }

    const handleVerifyCode = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')
        try {
            await api.post('core/auth-reset/verify-code/', { email: resetEmail, code: resetCode });
            setStep('forgot-reset');
        } catch (err: any) {
            setError(err.response?.data?.error || "Invalid or expired code");
        } finally {
            setLoading(false)
        }
    }

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault()
        if (newPassword !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }
        setLoading(true)
        setError('')
        try {
            await api.post('core/auth-reset/reset-password/', { email: resetEmail, code: resetCode, password: newPassword });
            toast.success("Password reset successfully. You can now login.");
            setStep('login');
        } catch (err: any) {
            setError(err.response?.data?.error || "Failed to reset password");
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] p-6 font-sans">
            <div className="max-w-md w-full space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">

                {/* ── Branding Section (Always Centered & On Top) ── */}
                <div className="flex flex-col items-center text-center space-y-6">
                    <div className="relative group transition-all duration-500 hover:scale-110">
                        <div className="absolute inset-0 bg-[#00A8E8]/20 rounded-full blur-2xl group-hover:bg-[#00A8E8]/40 transition-all"></div>
                        {clinicLogo ? (
                            <img src={clinicLogo} alt={clinicName} className="relative w-28 h-28 rounded-full border-4 border-white shadow-2xl object-contain bg-white" />
                        ) : (
                            <div className="relative w-28 h-28 bg-[#0A1B39] rounded-full border-4 border-white shadow-2xl flex items-center justify-center text-white font-black text-4xl italic">
                                {clinicName[0]}
                            </div>
                        )}
                        <div className="absolute -bottom-2 -right-2 bg-[#00A8E8] text-white p-2 rounded-xl shadow-lg border-2 border-white">
                            <ShieldCheck size={20} />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <h1 className="text-4xl font-black text-[#0A1B39] tracking-tighter uppercase">{clinicName}</h1>
                        <p className="text-[11px] font-black text-gray-400 uppercase tracking-[.4em]">{clinicSlogan}</p>
                    </div>
                </div>

                {/* ── Main Auth Card ── */}
                <div className="bg-white rounded-[40px] shadow-2xl shadow-slate-200/50 p-10 border border-white relative overflow-hidden">

                    {/* Background decoration */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#00A8E8]/5 rounded-bl-full -mr-10 -mt-10"></div>

                    {step === 'login' && (
                        <div className="space-y-8 animate-in fade-in duration-500">
                            <div className="space-y-1">
                                <h2 className="text-2xl font-black text-[#0A1D37]">Access Portal</h2>
                                <p className="text-sm font-bold text-gray-300">Welcome back, Please enter your details</p>
                            </div>

                            {error && (
                                <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-500 text-xs font-bold animate-shake">
                                    <AlertTriangle size={18} />
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleLogin} className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Username / Email</label>
                                    <div className="relative">
                                        <User className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                        <Input
                                            placeholder="Consultant Username"
                                            className="h-14 pl-14 pr-6 bg-slate-50 border-none rounded-2xl text-[#0A1D37] font-bold focus:ring-[#00A8E8]/20 focus:bg-white transition-all placeholder:text-gray-200"
                                            required
                                            value={username}
                                            onChange={(e) => setUsername(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Access Key</label>
                                    <div className="relative">
                                        <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                        <Input
                                            type="password"
                                            placeholder="••••••••"
                                            className="h-14 pl-14 pr-6 bg-slate-50 border-none rounded-2xl text-[#0A1D37] font-bold focus:ring-[#00A8E8]/20 focus:bg-white transition-all placeholder:text-gray-200"
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center justify-between px-1">
                                    <label className="flex items-center gap-3 cursor-pointer group">
                                        <input
                                            type="checkbox"
                                            checked={rememberMe}
                                            onChange={e => setRememberMe(e.target.checked)}
                                            className="w-5 h-5 rounded-lg border-2 border-slate-200 text-[#00A8E8] focus:ring-[#00A8E8] transition-all cursor-pointer"
                                        />
                                        <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest group-hover:text-[#0A1B39] transition-colors">Keep me signed in</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setStep('forgot-request')}
                                        className="text-[11px] font-black text-[#00A8E8] uppercase tracking-widest hover:underline"
                                    >
                                        Recover Key
                                    </button>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full h-16 text-xs font-black bg-[#0A1B39] hover:bg-[#00A8E8] text-white rounded-3xl shadow-xl shadow-slate-200 uppercase tracking-[.2em] transition-all flex items-center justify-center gap-4 group"
                                >
                                    {loading ? (
                                        <Loader2 className="animate-spin" size={24} />
                                    ) : (
                                        <>
                                            <span>Initialize Session</span>
                                            <ArrowRight size={18} className="translate-x-0 group-hover:translate-x-2 transition-transform" />
                                        </>
                                    )}
                                </Button>
                            </form>
                        </div>
                    )}

                    {step === 'forgot-request' && (
                        <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                            <div className="space-y-1">
                                <h2 className="text-2xl font-black text-[#0A1D37]">Password Recovery</h2>
                                <p className="text-sm font-bold text-gray-300">Enter your registered email to receive a code</p>
                            </div>

                            {error && (
                                <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-500 text-xs font-bold">
                                    <AlertTriangle size={18} />
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleRequestReset} className="space-y-8">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Email Address</label>
                                    <div className="relative">
                                        <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                        <Input
                                            type="email"
                                            placeholder="your@email.com"
                                            className="h-14 pl-14 pr-6 bg-slate-50 border-none rounded-2xl text-[#0A1D37] font-bold focus:ring-[#00A8E8]/20 focus:bg-white transition-all placeholder:text-gray-200"
                                            required
                                            value={resetEmail}
                                            onChange={(e) => setResetEmail(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col gap-4">
                                    <Button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full h-16 text-xs font-black bg-[#0A1B39] text-white rounded-3xl shadow-xl uppercase tracking-widest"
                                    >
                                        {loading ? <Loader2 className="animate-spin" size={24} /> : 'Send Verification Code'}
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        onClick={() => setStep('login')}
                                        className="h-12 text-[10px] font-black text-gray-400 uppercase tracking-widest"
                                    >
                                        Back to Login
                                    </Button>
                                </div>
                            </form>
                        </div>
                    )}

                    {step === 'forgot-verify' && (
                        <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                            <div className="space-y-1">
                                <h2 className="text-2xl font-black text-[#0A1D37]">Verify Integrity</h2>
                                <p className="text-sm font-bold text-gray-300">Enter the 6-digit code sent to {resetEmail}</p>
                            </div>

                            {error && (
                                <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-500 text-xs font-bold">
                                    <AlertTriangle size={18} />
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleVerifyCode} className="space-y-8">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">6-Digit Code</label>
                                    <div className="relative">
                                        <ShieldCheck className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                        <Input
                                            type="text"
                                            maxLength={6}
                                            placeholder="000000"
                                            className="h-14 pl-14 pr-6 bg-slate-50 border-none rounded-2xl text-[#0A1D37] font-black text-2xl tracking-[.5em] focus:ring-[#00A8E8]/20 focus:bg-white transition-all placeholder:text-gray-200"
                                            required
                                            value={resetCode}
                                            onChange={(e) => setResetCode(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col gap-4">
                                    <Button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full h-16 text-xs font-black bg-[#00A8E8] text-white rounded-3xl shadow-xl uppercase tracking-widest"
                                    >
                                        {loading ? <Loader2 className="animate-spin" size={24} /> : 'Verify Code'}
                                    </Button>
                                    <button
                                        type="button"
                                        onClick={() => setStep('forgot-request')}
                                        className="text-[10px] font-semibold text-[#00A8E8] hover:underline"
                                    >
                                        Resend Code
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {step === 'forgot-reset' && (
                        <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                            <div className="space-y-1">
                                <h2 className="text-2xl font-black text-[#0A1D37]">Update Access Key</h2>
                                <p className="text-sm font-bold text-gray-300">Set a new secure password for your account</p>
                            </div>

                            {error && (
                                <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-500 text-xs font-bold">
                                    <AlertTriangle size={18} />
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleResetPassword} className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">New Password</label>
                                    <div className="relative">
                                        <KeyRound className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                        <Input
                                            type="password"
                                            placeholder="••••••••"
                                            className="h-14 pl-14 pr-6 bg-slate-50 border-none rounded-2xl text-[#0A1D37] font-bold focus:ring-[#00A8E8]/20 focus:bg-white transition-all placeholder:text-gray-200"
                                            required
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Confirm Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                        <Input
                                            type="password"
                                            placeholder="••••••••"
                                            className="h-14 pl-14 pr-6 bg-slate-50 border-none rounded-2xl text-[#0A1D37] font-bold focus:ring-[#00A8E8]/20 focus:bg-white transition-all placeholder:text-gray-200"
                                            required
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full h-16 text-xs font-black bg-green-600 hover:bg-green-700 text-white rounded-3xl shadow-xl uppercase tracking-widest mt-4"
                                >
                                    {loading ? <Loader2 className="animate-spin" size={24} /> : 'Update Access & Login'}
                                </Button>
                            </form>
                        </div>
                    )}
                </div>

                <div className="text-center space-y-4">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-[.5em]">
                        © 2026 {clinicName} · Security Protocol Active
                    </p>
                    <div className="flex items-center justify-center gap-6 opacity-30 grayscale transition-all hover:grayscale-0 hover:opacity-100">
                        <CheckCircle2 size={24} className="text-[#00A8E8]" />
                        <ShieldCheck size={24} className="text-[#00A8E8]" />
                        <Lock size={20} className="text-[#00A8E8]" />
                    </div>
                </div>
            </div>
        </div>
    )
}

export default LoginPage
