import React, { useState, useEffect } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import {
    Users,
    Calendar,
    LayoutDashboard,
    Stethoscope,
    CreditCard,
    Settings,
    LogOut,
    Clock,
    FileText,
    BarChart,
    DollarSign,
    ShieldCheck,
    Save,
    Search,
    Bell,
    MessageSquare,
    ChevronDown,
    Headphones
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { cn } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import api from '@/api/axios'

const MainLayout = () => {
    const { user, logout } = useAuthStore()
    const navigate = useNavigate()
    const location = useLocation()
    const [searchQuery, setSearchQuery] = useState("")
    const [isCollapsed, setIsCollapsed] = useState(false)

    const { data: searchResults = [], isLoading: isSearchLoading } = useQuery({
        queryKey: ['patient-search', searchQuery],
        queryFn: async () => {
            if (searchQuery.length < 2) return [];
            const res = await api.get(`patients/?search=${searchQuery}`);
            return Array.isArray(res.data) ? res.data : res.data.results || [];
        },
        enabled: searchQuery.length >= 2
    })

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    interface MenuItem {
        name: string;
        href: string;
        icon: any;
        badge?: number;
    }

    interface MenuGroup {
        group: string | null;
        items: MenuItem[];
    }

    const PERMISSION_MAPPING: Record<string, string> = {
        'Dashboard': 'can_access_dashboard',
        'Patients': 'can_access_patients',
        'Appointments': 'can_access_appointments',
        'Waiting Room': 'can_access_waiting_room',
        'Payments': 'can_access_payments',
        'Invoices': 'can_access_invoices',
        'Treatment catalog': 'can_access_treatments',
        'Statistics': 'can_access_statistics',
        'Finances': 'can_access_finances',
        'Settings': 'can_access_settings',
        'eTIMS / KRA': 'can_access_kra',
        'Backup': 'can_access_backup',
        'Support': 'can_access_support',
    };

    const hasPermission = (itemName: string) => {
        if (!user) return false;
        // Super admins or Roles with is_admin flag bypass checks
        if (user.role === 'SUPER_ADMIN' || user.role_data?.is_admin) return true;

        const permissionKey = PERMISSION_MAPPING[itemName];
        if (!permissionKey) return true; // Default to true if not mapped in this dictionary

        return !!user.role_data?.[permissionKey];
    };

    const { data: clinic } = useQuery({
        queryKey: ['clinic-settings'],
        queryFn: async () => {
            const response = await api.get('core/clinic-settings/current/');
            return response.data;
        }
    });

    useEffect(() => {
        if (clinic?.logo) {
            let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
            if (!link) {
                link = document.createElement('link');
                link.rel = 'icon';
                document.head.appendChild(link);
            }
            link.href = clinic.logo;
        }
        if (clinic?.name) {
            document.title = `${clinic.name} | SmileFlow`;
        }
    }, [clinic?.logo, clinic?.name]);

    // Live waiting room badge — same query key as WaitingRoomPage and AppointmentsPage invalidation
    const { data: waitingRoomData } = useQuery({
        queryKey: ['waiting-room'],
        queryFn: async () => {
            const res = await api.get('appointments/waiting-room/')
            return res.data
        },
        refetchInterval: 60_000,
    })
    const waitingCount = (() => {
        const results = waitingRoomData?.results || (Array.isArray(waitingRoomData) ? waitingRoomData : [])
        return results.filter((e: any) => e.status === 'WAITING').length
    })()

    const menuGroups: MenuGroup[] = [
        {
            group: null, // Dashboard
            items: [
                { name: 'Dashboard', href: '/', icon: LayoutDashboard },
            ].filter(item => hasPermission(item.name))
        },
        {
            group: 'GESTION',
            items: [
                { name: 'Appointments', href: '/appointments', icon: Calendar },
                { name: 'Patients', href: '/patients', icon: Users },
                { name: 'Waiting Room', href: '/waiting-room', icon: Clock, badge: waitingCount || undefined },
            ].filter(item => hasPermission(item.name))
        },
        {
            group: 'FINANCES',
            items: [
                { name: 'Payments', href: '/payments', icon: CreditCard },
                { name: 'Invoices', href: '/invoices', icon: FileText },
            ].filter(item => hasPermission(item.name))
        },
        {
            group: 'ADMINISTRATION',
            items: [
                { name: 'Treatment catalog', href: '/treatments', icon: Stethoscope },
                { name: 'Statistics', href: '/statistics', icon: BarChart },
                { name: 'Finances', href: '/admin/finances', icon: DollarSign },
                { name: 'Settings', href: '/settings', icon: Settings },
                { name: 'eTIMS / KRA', href: '/kra', icon: ShieldCheck },
                { name: 'Backup', href: '/backup', icon: Save },
                { name: 'Support', href: '/support', icon: Headphones },
            ].filter(item => hasPermission(item.name))
        }
    ].filter(group => group.items.length > 0);

    return (
        <div className="flex h-screen bg-[#F0F2F5] print:bg-white print:h-auto print:block overflow-hidden">
            {/* Sidebar - PharmaCare inspired dark blue */}
            <div className={cn(
                "bg-[#0A1D37] text-[#8ea8c3] flex flex-col transition-all duration-300 print:hidden z-20",
                isCollapsed ? "w-20" : "w-64"
            )}>
                <div className={cn("p-6 mb-4 transition-all", isCollapsed && "px-4")}>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#00A8E8] rounded-xl flex items-center justify-center text-white font-black text-xl overflow-hidden shadow-lg shadow-blue-500/20 shrink-0">
                            {clinic?.logo ? (
                                <img src={clinic.logo} alt="logo" className="w-full h-full object-cover" />
                            ) : (
                                <span>{clinic?.name?.[0] || 'S'}</span>
                            )}
                        </div>
                        {!isCollapsed && (
                            <h1 className="text-xl font-black text-white tracking-tighter leading-none animate-in fade-in slide-in-from-left-2 duration-300">
                                {clinic?.name || 'SmileFlow'}
                            </h1>
                        )}
                    </div>
                </div>

                <nav className="flex-1 overflow-y-auto scrollbar-hide px-3 space-y-6">
                    {menuGroups.map((group, gIdx) => (
                        <div key={gIdx} className="space-y-1">
                            {group.group && !isCollapsed && (
                                <h3 className="px-3 text-[10px] font-bold text-[#5c728a] tracking-widest mb-2 uppercase animate-in fade-in duration-300">
                                    {group.group}
                                </h3>
                            )}
                            {group.items.map((item) => (
                                <Link
                                    key={item.href}
                                    to={item.href}
                                    title={isCollapsed ? item.name : undefined}
                                    className={cn(
                                        "flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 group relative",
                                        location.pathname === item.href
                                            ? "bg-[#00A8E8] text-white shadow-lg shadow-[#00A8E8]/20"
                                            : "hover:bg-white/5 hover:text-white"
                                    )}
                                >
                                    <div className="flex items-center gap-3" >
                                        <item.icon size={18} className={cn("shrink-0", location.pathname === item.href ? "text-white" : "text-[#5c728a] group-hover:text-white transition-colors")} />
                                        {!isCollapsed && <span className="animate-in fade-in slide-in-from-left-2 duration-300">{item.name}</span>}
                                    </div>
                                    {item.badge && (
                                        <span className={cn(
                                            "bg-[#00A8E8] text-white text-[10px] font-bold rounded-full flex items-center justify-center transition-all",
                                            isCollapsed ? "absolute -top-1 -right-1 w-4 h-4" : "w-5 h-5 ml-auto"
                                        )}>
                                            {item.badge}
                                        </span>
                                    )}
                                </Link>
                            ))}
                        </div>
                    ))}
                </nav>

                <div className={cn("p-4 border-t border-white/5 transition-all", isCollapsed && "px-2")}>
                    <button onClick={handleLogout} className={cn("flex items-center gap-3 px-3 py-2 text-sm font-medium hover:text-white w-full transition-all", isCollapsed && "justify-center")}>
                        <LogOut size={18} className="shrink-0" />
                        {!isCollapsed && <span>Logout</span>}
                    </button>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden print:overflow-visible print:block">
                {/* Topbar */}
                <header className="h-16 bg-white border-b flex items-center justify-between px-8 print:hidden transition-all shrink-0">
                    <div className="flex items-center gap-4 flex-1">
                        <button
                            onClick={() => setIsCollapsed(!isCollapsed)}
                            className="text-gray-400 hover:text-[#00A8E8] transition-all transform hover:scale-110 active:scale-95"
                        >
                            <LayoutDashboard size={20} className={cn("transition-transform duration-500", isCollapsed && "rotate-180")} />
                        </button>
                        <div className="relative w-full max-w-md ml-4">
                            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search for a patient ..."
                                className="w-full pl-10 pr-4 py-2 bg-[#f8f9fa] border-0 rounded-full text-sm focus:ring-2 focus:ring-[#00A8E8]/20 transition-all outline-none"
                            />
                            {/* Search Results Dropdown */}
                            {searchQuery && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-300">
                                    {isSearchLoading ? (
                                        <div className="p-4 text-center text-[10px] font-black text-gray-400 uppercase tracking-widest">Searching...</div>
                                    ) : searchResults.length > 0 ? (
                                        <div className="max-h-[300px] overflow-y-auto py-2">
                                            {searchResults.map((p: any) => (
                                                <button
                                                    key={p.id}
                                                    onClick={() => {
                                                        navigate(`/patients/${p.id}`);
                                                        setSearchQuery("");
                                                    }}
                                                    className="w-full px-5 py-3 hover:bg-blue-50 flex items-center justify-between group transition-colors"
                                                >
                                                    <div className="flex items-center gap-3 text-left">
                                                        <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-[#00A8E8] font-black text-xs border border-blue-100">
                                                            {p.first_name?.[0]}{p.last_name?.[0]}
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-black text-[#0A1B39]">{p.first_name} {p.last_name}</p>
                                                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">{p.cin || p.phone || "No CIN/Phone"}</p>
                                                        </div>
                                                    </div>
                                                    <ChevronDown size={14} className="text-gray-300 -rotate-90 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-4 text-center text-[10px] font-black text-gray-400 uppercase tracking-widest">No patients found</div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-4 mr-4">
                            <button className="relative text-gray-400 hover:text-[#00A8E8] transition-colors"><Bell size={20} /><span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span></button>
                            <button className="text-gray-400 hover:text-[#00A8E8] transition-colors" onClick={() => navigate('/support')}><MessageSquare size={20} /></button>
                        </div>

                        <div className="relative group/profile">
                            <div className="flex items-center gap-3 pl-6 border-l border-gray-100 py-2 cursor-pointer group-hover/profile:opacity-80 transition-opacity">
                                <div className="text-right hidden sm:block">
                                    <p className="text-xs font-black text-[#0A1D37] leading-tight">
                                        {user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : (user?.first_name || user?.username || 'Clinician')}
                                    </p>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tight mt-0.5">
                                        {user?.role_data?.name || (user?.role || 'Staff').toLowerCase().replace('_', ' ')}
                                    </p>
                                </div>
                                <div className="relative">
                                    <div className="w-10 h-10 rounded-xl bg-[#F0F7FF] flex items-center justify-center text-[#00A8E8] font-black text-xs border border-blue-100 uppercase shadow-sm">
                                        {(user?.first_name?.[0] || user?.username?.[0] || 'U')}{(user?.last_name?.[0] || user?.username?.[1] || 'S')}
                                    </div>
                                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
                                </div>
                                <ChevronDown size={14} className="text-gray-300 ml-1 transition-transform group-hover/profile:rotate-180 duration-300" />
                            </div>

                            {/* Dropdown Menu */}
                            <div className="absolute top-full right-0 mt-2 w-52 bg-white rounded-2xl shadow-2xl border border-gray-100 opacity-0 invisible group-hover/profile:opacity-100 group-hover/profile:visible transition-all duration-300 transform translate-y-2 group-hover/profile:translate-y-0 z-50 overflow-hidden py-1">
                                <button
                                    onClick={() => navigate('/settings')}
                                    className="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-center gap-3 text-sm font-bold text-gray-600 transition-colors"
                                >
                                    <Settings size={18} className="text-gray-400" />
                                    <span>Settings</span>
                                </button>
                                <div className="h-px bg-slate-50 my-1 mx-4" />
                                <button
                                    onClick={handleLogout}
                                    className="w-full px-4 py-3 text-left hover:bg-rose-50 flex items-center gap-3 text-sm font-bold text-rose-500 transition-colors"
                                >
                                    <LogOut size={18} className="text-rose-400" />
                                    <span>Logout</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto overflow-x-hidden p-8 scroll-smooth print:p-0 print:overflow-visible">
                    <Outlet />
                </main>
            </div>
        </div>
    )
}

export default MainLayout
