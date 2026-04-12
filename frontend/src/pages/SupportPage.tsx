import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    MessageCircle,
    Mail,
    ArrowLeft,
    Headphones,
    Clock,
    Info,
    ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const SupportPage = () => {
    const navigate = useNavigate();

    const handleWhatsApp = () => {
        window.open('https://wa.me/254793620273', '_blank');
    };

    const handleEmail = () => {
        window.location.href = 'mailto:ningareagan001@gmail.com?subject=Support Request - SmileFlow';
    };

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* Header section */}
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-black text-[#0A1B39] tracking-tight">Support</h1>
                <Button
                    variant="outline"
                    onClick={() => navigate(-1)}
                    className="rounded-xl border-gray-200 font-bold text-gray-500 hover:text-[#00A8E8] hover:border-[#00A8E8]/30 transition-all flex items-center gap-2"
                >
                    <ArrowLeft size={18} />
                    Back
                </Button>
            </div>

            {/* Info Banner */}
            <div className="p-6 rounded-[24px] bg-[#E0F2FE]/50 border border-[#BAE6FD] flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#00A8E8] shadow-sm shrink-0">
                    <Info size={20} className="fill-[#00A8E8] text-white" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-bold text-[#0369A1]">Need help?</p>
                    <p className="text-xs font-medium text-[#0369A1]/80 leading-relaxed capitalize">
                        Our technical support team is here to assist you with any questions or issues.
                    </p>
                </div>
            </div>

            {/* Main Content Card */}
            <Card className="rounded-[40px] border-0 shadow-2xl shadow-blue-900/5 overflow-hidden bg-white">
                {/* Blue Header Section */}
                <div className="bg-[#0077B6] p-12 text-center space-y-4">
                    <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto backdrop-blur-md">
                        <Headphones size={32} className="text-white" />
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-2xl font-black text-white tracking-tight">Technical Support</h2>
                        <p className="text-white/70 font-medium text-sm">Contact us through your preferred channel</p>
                    </div>
                </div>

                {/* Contact Options Section */}
                <div className="p-8 md:p-12 space-y-12">
                    <div className="grid md:grid-cols-2 gap-8">
                        {/* WhatsApp Card */}
                        <div className="group p-8 rounded-[32px] bg-[#FAFBFF] border border-gray-50 flex flex-col items-center text-center space-y-6 transition-all hover:shadow-xl hover:shadow-blue-900/5 hover:-translate-y-1">
                            <div className="w-16 h-16 rounded-full bg-[#25D366] flex items-center justify-center text-white shadow-lg shadow-emerald-200/50 group-hover:scale-110 transition-transform">
                                <MessageCircle size={32} fill="currentColor" />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-lg font-black text-[#0A1B39]">WhatsApp</h3>
                                <p className="text-sm font-bold text-gray-400 tracking-wider">+254 793 620 273</p>
                            </div>
                            <Button
                                onClick={handleWhatsApp}
                                className="w-full h-12 bg-[#25D366] hover:bg-[#1eb956] text-white rounded-xl font-black uppercase text-[11px] tracking-[0.1em] shadow-lg shadow-emerald-100 flex items-center gap-2 group/btn"
                            >
                                <MessageCircle size={16} />
                                Chat on WhatsApp
                                <ExternalLink size={14} className="ml-auto opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                            </Button>
                        </div>

                        {/* Email Card */}
                        <div className="group p-8 rounded-[32px] bg-[#FAFBFF] border border-gray-50 flex flex-col items-center text-center space-y-6 transition-all hover:shadow-xl hover:shadow-blue-900/5 hover:-translate-y-1">
                            <div className="w-16 h-16 rounded-full bg-[#0077B6] flex items-center justify-center text-white shadow-lg shadow-blue-200 group-hover:scale-110 transition-transform">
                                <Mail size={32} />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-lg font-black text-[#0A1B39]">Email</h3>
                                <p className="text-sm font-bold text-gray-400">ningareagan001@gmail.com</p>
                            </div>
                            <Button
                                onClick={handleEmail}
                                className="w-full h-12 bg-[#0077B6] hover:bg-[#023E8A] text-white rounded-xl font-black uppercase text-[11px] tracking-[0.1em] shadow-lg shadow-blue-100 flex items-center gap-2 group/btn"
                            >
                                <Mail size={16} />
                                Send Email
                                <ExternalLink size={14} className="ml-auto opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                            </Button>
                        </div>
                    </div>

                    {/* Working Hours */}
                    <div className="flex flex-col items-center gap-4 py-8 border-t border-gray-50">
                        <div className="flex items-center gap-2 text-gray-400">
                            <Clock size={16} />
                            <p className="text-[10px] font-black uppercase tracking-widest">Our support team is available</p>
                        </div>
                        <p className="text-sm font-bold text-[#0A1B39]">Monday - Friday: 9:00 AM - 6:00 PM</p>
                    </div>
                </div>
            </Card>
        </div>
    );
};

export default SupportPage;
