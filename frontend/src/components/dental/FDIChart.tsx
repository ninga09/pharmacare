import React, { useState } from 'react';
import { cn } from '../../lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Activity } from 'lucide-react';

// ─── Constants ──────────────────────────────────────────────────────────────
const STATUSES = {
    HEALTHY: { name: 'Healthy', color: '#FFFFFF', border: '#cbd5e1' },
    CAVITY: { name: 'Cavity', color: '#A18262', border: '#8B735B' },
    CROWN: { name: 'Crown', color: '#FFD700', border: '#EAB308' },
    IMPLANT: { name: 'Implant', color: '#94a3b8', border: '#64748b' },
    COMPOSITE: { name: 'Composite', color: '#9333ea', border: '#7e22ce' },
    EXTRACTION: { name: 'Extraction', color: '#e2e8f0', border: '#cbd5e1' },
    MILD: { name: 'Mild', color: '#FFD700', border: '#EAB308' },
    MODERATE: { name: 'Moderate', color: '#FF8C00', border: '#F97316' },
    SEVERE: { name: 'Severe', color: '#EF4444', border: '#DC2626' },
};

const getToothName = (num: number) => {
    const lastDigit = num % 10;
    const quadrant = Math.floor(num / 10);
    const names = ['', 'Central Incisor', 'Lateral Incisor', 'Canine', '1st Premolar', '2nd Premolar', '1st Molar', '2nd Molar', '3rd Molar'];
    const quadNames = ['', 'Upper Right', 'Upper Left', 'Lower Left', 'Lower Right', 'Upper Right Primary', 'Upper Left Primary', 'Lower Left Primary', 'Lower Right Primary'];
    return `${quadNames[quadrant]} ${names[lastDigit]}`;
};

// ─── Components ─────────────────────────────────────────────────────────────

const ToothIcon = ({ num, status = 'HEALTHY', color: customColor, isSelected = false, isUpper, onClick, isPrint = false }: { num: number, status?: string, color?: string, isSelected?: boolean, isUpper: boolean, onClick?: () => void, isPrint?: boolean }) => {
    const lastDigit = num % 10;

    // Normalize status to match our keys
    const normalizedStatus = (status?.toUpperCase() || 'HEALTHY') as keyof typeof STATUSES;
    const s = STATUSES[normalizedStatus] || STATUSES.HEALTHY;

    // Priority: Custom Color (from Chart) > Status Color (Initial/Proposed) > Healthy
    const color = customColor || s.color;
    const border = customColor ? customColor : s.border;

    let crownPath = "";
    let rootPath = "";

    if (lastDigit <= 2) { // Incisors
        crownPath = isUpper ? "M6,40 L34,40 L32,65 Q20,68 8,65 Z" : "M6,40 L34,40 L32,15 Q20,12 8,15 Z";
        rootPath = isUpper ? "M12,40 Q20,10 28,40" : "M12,40 Q20,70 28,40";
    } else if (lastDigit === 3) { // Canines
        crownPath = isUpper ? "M6,40 L34,40 L32,60 Q20,75 8,60 Z" : "M6,40 L34,40 L32,20 Q20,5 8,20 Z";
        rootPath = isUpper ? "M14,40 Q20,0 26,40" : "M14,40 Q20,80 26,40";
    } else if (lastDigit <= 5) { // Premolars
        crownPath = isUpper ? "M4,40 L36,40 L34,65 Q20,70 6,65 Z" : "M4,40 L36,40 L34,15 Q20,10 6,15 Z";
        rootPath = isUpper ? "M10,40 Q12,10 20,40 M20,40 Q28,10 30,40" : "M10,40 Q12,70 20,40 M20,40 Q28,70 30,40";
    } else { // Molars
        crownPath = isUpper ? "M2,40 L38,40 L36,68 Q20,72 4,68 Z" : "M2,40 L38,40 L36,12 Q20,8 4,12 Z";
        rootPath = isUpper ? "M8,40 Q4,10 12,40 M12,40 Q20,10 28,40 M28,40 Q36,10 32,40" : "M8,40 Q4,70 12,40 M12,40 Q20,70 28,40 M28,40 Q36,70 32,40";
    }

    const toothBaseColor = normalizedStatus === 'HEALTHY' ? '#FDFBF4' : color;
    const toothBorderColor = normalizedStatus === 'HEALTHY' ? '#D9D7CE' : border;

    const iconContent = (
        <div
            onClick={onClick}
            className={cn(
                "flex flex-col items-center gap-1.5 transition-all duration-200 relative",
                isPrint ? "" : "cursor-pointer group hover:scale-110",
                isSelected ? "scale-110 z-20 group ring-[2px] ring-offset-2 ring-[#00A8E8] rounded-2xl p-0.5 bg-blue-50/30 animate-pulse" : ""
            )}
        >
            {isUpper && (
                <div
                    className={cn(
                        "px-2 py-0.5 rounded shadow-sm border min-w-[28px] text-center transition-all",
                        !isPrint && "group-hover:scale-110",
                        customColor ? "border-transparent text-white" : "bg-white border-slate-100 text-slate-500"
                    )}
                    style={{ backgroundColor: customColor }}
                >
                    <span className={cn("text-[10px] font-black", !customColor && "text-slate-500")}>{num}</span>
                </div>
            )}
            <div className="w-10 h-20 relative">
                <svg viewBox="0 0 40 80" className="w-full h-full filter drop-shadow-sm">
                    <g>
                        <path d={rootPath} fill={toothBaseColor} stroke={toothBorderColor} strokeWidth="1.5" className="opacity-60" />
                        <path d={crownPath} fill={toothBaseColor} stroke={toothBorderColor} strokeWidth="2" />
                        <path d={crownPath} fill="black" className="opacity-5" />
                        {(normalizedStatus === 'CAVITY' || normalizedStatus === 'SEVERE') && <circle cx="20" cy={isUpper ? 55 : 25} r="4" fill="#5C4033" opacity="0.6" />}
                    </g>
                </svg>
            </div>
            {!isUpper && (
                <div
                    className={cn(
                        "px-2 py-0.5 rounded shadow-sm border min-w-[28px] text-center transition-all",
                        !isPrint && "group-hover:scale-110",
                        customColor ? "border-transparent text-white" : "bg-white border-slate-100 text-slate-500"
                    )}
                    style={{ backgroundColor: customColor }}
                >
                    <span className={cn("text-[10px] font-black", !customColor && "text-slate-500")}>{num}</span>
                </div>
            )}
        </div>
    );

    if (isPrint) return iconContent;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                {iconContent}
            </TooltipTrigger>
            <TooltipContent className="bg-[#0A1D37] text-white border-0 rounded-xl p-3 shadow-2xl">
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-300">Tooth {num}</span>
                    <span className="text-xs font-bold">{getToothName(num)}</span>
                    <div className="flex items-center gap-2 mt-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                        <span className="text-[10px] font-black uppercase">{s.name}</span>
                    </div>
                </div>
            </TooltipContent>
        </Tooltip>
    );
};

export const FDIChart = ({ mode = 'Current', passengerConditions = [], onToothClick, selectedTeeth = [], isPrint = false, hideHeader = false }: {
    mode?: 'Initial' | 'Current',
    passengerConditions?: any[],
    onToothClick?: (id: number) => void,
    selectedTeeth?: number[],
    isPrint?: boolean,
    hideHeader?: boolean
}) => {
    const [dentition, setDentition] = useState<'ADULT' | 'CHILD'>('ADULT');

    const findData = (id: number) => {
        const c = (Array.isArray(passengerConditions) ? passengerConditions : []).find(pc => String(pc.tooth_number) === String(id));
        return {
            status: c?.severity || c?.condition || 'HEALTHY',
            color: mode === 'Current' ? c?.color : undefined
        };
    };

    const ur = dentition === 'ADULT' ? [18, 17, 16, 15, 14, 13, 12, 11] : [55, 54, 53, 52, 51];
    const ul = dentition === 'ADULT' ? [21, 22, 23, 24, 25, 26, 27, 28] : [61, 62, 63, 64, 65];
    const ll = dentition === 'ADULT' ? [31, 32, 33, 34, 35, 36, 37, 38] : [71, 72, 73, 74, 75];
    const lr = dentition === 'ADULT' ? [48, 47, 46, 45, 44, 43, 42, 41] : [85, 84, 83, 82, 81];

    const legend = mode === 'Initial'
        ? [STATUSES.HEALTHY, STATUSES.MILD, STATUSES.MODERATE, STATUSES.SEVERE]
        : [STATUSES.HEALTHY, STATUSES.CAVITY, STATUSES.CROWN, STATUSES.IMPLANT, STATUSES.COMPOSITE, STATUSES.EXTRACTION];

    const chartContent = (
        <div className={cn("bg-white overflow-hidden animate-in fade-in duration-500 max-w-5xl mx-auto", isPrint ? "" : "border border-gray-100 rounded-[40px] shadow-2xl my-8")}>
            {/* ── Header ── */}
            {!isPrint && !hideHeader && (
                <div className="bg-white flex items-center justify-center py-10 px-4">
                    <div className="flex items-center gap-10">
                        <div className="w-20 h-[2px] bg-blue-100 rounded-full" />
                        <span className="text-xl font-black text-[#0A1B39] tracking-[0.1em] uppercase flex items-center gap-4">
                            🦷 DENTAL CHART - FDI NUMBERING
                        </span>
                        <div className="w-20 h-[2px] bg-blue-100 rounded-full" />
                    </div>
                </div>
            )}

            {/* ── Toggles ── */}
            {!isPrint && !hideHeader && (
                <div className="flex justify-center pb-8 px-4 bg-white">
                    <div className="inline-flex bg-white rounded-2xl border-2 border-[#0A1B39] overflow-hidden shadow-sm">
                        <button
                            onClick={() => setDentition('ADULT')}
                            className={cn(
                                "flex items-center gap-3 px-12 py-3 transition-all font-black text-[11px] uppercase tracking-[.1em]",
                                dentition === 'ADULT' ? "bg-[#0A1B39] text-white" : "bg-white text-[#0A1B39] hover:bg-slate-50"
                            )}
                        >
                            <span className="flex items-center gap-2">
                                <Activity size={12} className={dentition === 'ADULT' ? "text-white" : "text-[#0A1B39] opacity-50"} />
                                Adult (32)
                            </span>
                        </button>
                        <button
                            onClick={() => setDentition('CHILD')}
                            className={cn(
                                "flex items-center gap-3 px-12 py-3 transition-all font-black text-[11px] uppercase tracking-[.1em] border-l-2 border-[#0A1B39]",
                                dentition === 'CHILD' ? "bg-[#0A1B39] text-white" : "bg-white text-[#0A1B39] hover:bg-slate-50"
                            )}
                        >
                            <span className="flex items-center gap-2">
                                <Activity size={12} className={dentition === 'CHILD' ? "text-white" : "text-[#0A1B39] opacity-50"} />
                                Child (20)
                            </span>
                        </button>
                    </div>
                </div>
            )}

            <div className={cn("relative", isPrint ? "p-4 space-y-6" : "p-8 space-y-12")}>
                <div className="absolute top-1/2 left-4 right-4 h-px bg-slate-100 -mt-px" />
                <div className="absolute left-1/2 top-4 bottom-4 w-px bg-red-500/30 -ml-px z-0" />

                {/* ── Maxillary (Upper) ── */}
                <div className="space-y-4 relative z-10">
                    <div className="flex items-center justify-center gap-3 text-[9px] font-black text-slate-400 uppercase tracking-[.3em]">
                        <span className="text-sm leading-none text-blue-400/50">▲</span> MAXILLARY (UPPER)
                    </div>
                    <div className="flex justify-center items-end relative">
                        <div className="flex gap-2">
                            {ur.map(n => {
                                const data = findData(n);
                                return <ToothIcon key={n} num={n} isUpper={true} status={data.status} color={data.color} isSelected={selectedTeeth.includes(n)} onClick={isPrint ? undefined : () => onToothClick?.(n)} isPrint={isPrint} />;
                            })}
                        </div>
                        <div className="w-4" />
                        <div className="flex gap-2">
                            {ul.map(n => {
                                const data = findData(n);
                                return <ToothIcon key={n} num={n} isUpper={true} status={data.status} color={data.color} isSelected={selectedTeeth.includes(n)} onClick={isPrint ? undefined : () => onToothClick?.(n)} isPrint={isPrint} />;
                            })}
                        </div>
                    </div>
                </div>

                {/* ── Mandibular (Lower) ── */}
                <div className="space-y-4 relative z-10">
                    <div className="flex justify-center items-start relative">
                        <div className="flex gap-2">
                            {lr.map(n => {
                                const data = findData(n);
                                return <ToothIcon key={n} num={n} isUpper={false} status={data.status} color={data.color} isSelected={selectedTeeth.includes(n)} onClick={isPrint ? undefined : () => onToothClick?.(n)} isPrint={isPrint} />;
                            })}
                        </div>
                        <div className="w-4" />
                        <div className="flex gap-2">
                            {ll.map(n => {
                                const data = findData(n);
                                return <ToothIcon key={n} num={n} isUpper={false} status={data.status} color={data.color} isSelected={selectedTeeth.includes(n)} onClick={isPrint ? undefined : () => onToothClick?.(n)} isPrint={isPrint} />;
                            })}
                        </div>
                    </div>
                    <div className="flex items-center justify-center gap-3 text-[9px] font-black text-slate-400 uppercase tracking-[.3em]">
                        <span className="text-sm leading-none text-blue-400/50">▼</span> MANDIBULAR (LOWER)
                    </div>
                </div>
            </div>

            {/* ── Legend ── */}
            <div className={cn("border-t border-gray-50 flex flex-wrap justify-center gap-x-6 gap-y-2", isPrint ? "p-4" : "bg-slate-50/30 p-6")}>
                {legend.map((s) => (
                    <div key={s.name} className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded shadow-sm border border-slate-200" style={{ backgroundColor: s.color }} />
                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-[.2em]">{s.name}</span>
                    </div>
                ))}
            </div>
        </div>
    );

    return <TooltipProvider>{chartContent}</TooltipProvider>;
};

