import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image, Font } from '@react-pdf/renderer';
import { format } from 'date-fns';

// Register fonts if needed, or use defaults
// Font.register({ family: 'Inter', src: '...' });

const styles = StyleSheet.create({
    page: {
        padding: 40,
        color: '#0A1D37',
        fontSize: 10,
    },
    container: {
        border: '2pt solid #0A1D37',
    },
    header: {
        flexDirection: 'row',
        borderBottom: '2pt solid #0A1D37',
    },
    logoBox: {
        width: '25%',
        borderRight: '2pt solid #0A1D37',
        padding: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titleBox: {
        width: '50%',
        borderRight: '2pt solid #0A1D37',
        padding: 15,
        textAlign: 'center',
    },
    idBox: {
        width: '25%',
        padding: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f8fafc',
    },
    clinicTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    sectionHead: {
        backgroundColor: '#0A1D37',
        color: 'white',
        padding: '4 10',
        fontSize: 9,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    infoGrid: {
        flexDirection: 'row',
        borderBottom: '2pt solid #0A1D37',
    },
    infoCol: {
        width: '50%',
        padding: 10,
    },
    field: {
        flexDirection: 'row',
        marginBottom: 6,
    },
    label: {
        width: 80,
        fontSize: 8,
        color: '#64748b',
        fontWeight: 'bold',
    },
    value: {
        flex: 1,
        borderBottom: '0.5pt solid #e2e8f0',
        fontWeight: 'bold',
    },
    table: {
        width: '100%',
        borderBottom: '2pt solid #0A1D37',
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#f8fafc',
        borderBottom: '1pt solid #0A1D37',
    },
    tableRow: {
        flexDirection: 'row',
        borderBottom: '0.5pt solid #e2e8f0',
        minHeight: 25,
        alignItems: 'center',
    },
    colDate: { width: '15%', textAlign: 'center', borderRight: '0.5pt solid #0A1D37', padding: 4 },
    colTooth: { width: '10%', textAlign: 'center', borderRight: '0.5pt solid #0A1D37', padding: 4 },
    colCode: { width: '15%', textAlign: 'center', borderRight: '0.5pt solid #0A1D37', padding: 4 },
    colDesc: { width: '42%', borderRight: '0.5pt solid #0A1D37', padding: 4 },
    colRat: { width: '8%', textAlign: 'center', borderRight: '0.5pt solid #0A1D37', padding: 4 },
    colAmount: { width: '20%', textAlign: 'right', padding: 4 },

    footerGrid: {
        flexDirection: 'row',
        borderBottom: '2pt solid #0A1D37',
        minHeight: 120,
    },
    chartBox: {
        width: '65%',
        borderRight: '2pt solid #0A1D37',
        padding: 15,
        alignItems: 'center',
    },
    totalBox: {
        width: '35%',
        padding: 15,
    },
    toothBox: {
        width: 14,
        height: 14,
        border: '0.5pt solid #0A1D37',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 7,
        marginRight: 1,
    },
    toothBoxFilled: {
        backgroundColor: '#0A1D37',
        color: 'white',
    },
    quadrant: {
        flexDirection: 'row',
        marginBottom: 2,
    },
    sigGrid: {
        flexDirection: 'row',
    },
    sigCol: {
        width: '50%',
        padding: 20,
        borderRight: '2pt solid #0A1D37',
    },
});

interface InsurancePDFProps {
    patient: any;
    clinicSettings: any;
    allPlanItems: any[];
    financialSummary: any;
    totalPlannedCost: number;
}

const InsurancePDF = ({ patient, clinicSettings, allPlanItems, financialSummary, totalPlannedCost }: InsurancePDFProps) => {
    const patientName = `${patient?.last_name || ''} ${patient?.first_name || ''}`;
    const patientNo = `P-${String(patient?.id || '').padStart(5, '0')}`;
    const dateStr = format(new Date(), 'dd/MM/yyyy');

    const renderQuadrant = (teeth: number[]) => (
        <View style={styles.quadrant}>
            {teeth.map(t => {
                const isTreated = allPlanItems.some(i => (i.tooth_number || '').split(',').map((s: string) => s.trim()).includes(String(t)));
                return (
                    <View key={t} style={[styles.toothBox, isTreated ? styles.toothBoxFilled : {}]}>
                        <Text>{t}</Text>
                    </View>
                );
            })}
        </View>
    );

    return (
        <Document title={`Insurance Care Sheet - ${patientName}`}>
            <Page size="A4" style={styles.page}>
                <View style={styles.container}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.logoBox}>
                            {clinicSettings?.logo ? (
                                <Image src={clinicSettings.logo} style={{ width: 60, height: 60, objectFit: 'contain' }} />
                            ) : (
                                <Text style={{ fontSize: 30 }}>🦷</Text>
                            )}
                        </View>
                        <View style={styles.titleBox}>
                            <Text style={styles.clinicTitle}>{clinicSettings?.name || 'KENYA DENTAL CLINIC'}</Text>
                            <Text style={{ fontSize: 9, color: '#64748b' }}>Health Coverage Sheet</Text>
                            <Text style={{ fontSize: 7, textTransform: 'uppercase', marginTop: 4 }}>Republic of Kenya</Text>
                        </View>
                        <View style={styles.idBox}>
                            <Text style={{ fontSize: 7, color: '#94a3b8', marginBottom: 2 }}>PATIENT NO.</Text>
                            <View style={{ border: '1pt solid #0A1D37', padding: '2 8' }}>
                                <Text style={{ fontWeight: 'bold' }}>{patientNo}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Section I */}
                    <Text style={styles.sectionHead}>I. PATIENT IDENTIFICATION</Text>
                    <View style={styles.infoGrid}>
                        <View style={[styles.infoCol, { borderRight: '2pt solid #0A1D37' }]}>
                            <View style={styles.field}><Text style={styles.label}>Name :</Text><Text style={styles.value}>{patientName}</Text></View>
                            <View style={styles.field}><Text style={styles.label}>Date of Birth :</Text><Text style={styles.value}>{patient?.date_of_birth ? format(new Date(patient.date_of_birth), 'dd/MM/yyyy') : '—'}</Text></View>
                            <View style={styles.field}><Text style={styles.label}>Address :</Text><Text style={styles.value}>{patient?.residence || '—'}</Text></View>
                        </View>
                        <View style={styles.infoCol}>
                            <View style={styles.field}><Text style={styles.label}>ID Card :</Text><Text style={styles.value}>{patient?.id_number || '—'}</Text></View>
                            <View style={[styles.field, { marginTop: 15 }]}><Text style={styles.label}>Insurance :</Text><Text style={styles.value}>{patient?.insurance_name || '—'}</Text></View>
                            <View style={styles.field}><Text style={styles.label}>Member # :</Text><Text style={styles.value}>{patient?.insurance_number || '—'}</Text></View>
                        </View>
                    </View>

                    {/* Section II */}
                    <Text style={styles.sectionHead}>II. PRACTITIONER IDENTIFICATION</Text>
                    <View style={styles.infoGrid}>
                        <View style={[styles.infoCol, { borderRight: '2pt solid #0A1D37' }]}>
                            <View style={styles.field}><Text style={styles.label}>Clinic Name :</Text><Text style={styles.value}>{clinicSettings?.name || 'KENYA DENTAL CLINIC'}</Text></View>
                            <View style={styles.field}><Text style={styles.label}>Clinic Address :</Text><Text style={styles.value}>{clinicSettings?.address || 'P.O.BOX 360 - 40600 - SIAYA'}</Text></View>
                        </View>
                        <View style={styles.infoCol}>
                            <View style={styles.field}><Text style={styles.label}>Specialty :</Text><Text style={styles.value}>Dental Surgeon</Text></View>
                            <View style={styles.field}><Text style={styles.label}>Phone :</Text><Text style={styles.value}>{clinicSettings?.phone || '(+254) 710254109'}</Text></View>
                        </View>
                    </View>

                    {/* Section III */}
                    <Text style={styles.sectionHead}>III. PROCEDURES PERFORMED</Text>
                    <View style={styles.table}>
                        <View style={styles.tableHeader}>
                            <Text style={[styles.colDate, { fontSize: 8, fontWeight: 'bold' }]}>Date</Text>
                            <Text style={[styles.colTooth, { fontSize: 8, fontWeight: 'bold' }]}>Tooth</Text>
                            <Text style={[styles.colCode, { fontSize: 8, fontWeight: 'bold' }]}>Code</Text>
                            <Text style={[styles.colDesc, { fontSize: 8, fontWeight: 'bold' }]}>Description</Text>
                            <Text style={[styles.colRat, { fontSize: 8, fontWeight: 'bold' }]}>Rat.</Text>
                            <Text style={[styles.colAmount, { fontSize: 8, fontWeight: 'bold' }]}>Amount</Text>
                        </View>
                        {allPlanItems.map((item, index) => (
                            <View key={index} style={styles.tableRow}>
                                <Text style={styles.colDate}>{(item.created || item.plan_created) ? format(new Date(item.created || item.plan_created), 'dd/MM/yyyy') : '—'}</Text>
                                <Text style={styles.colTooth}>{item.tooth_number || '—'}</Text>
                                <Text style={styles.colCode}>{item.procedure_code || '—'}</Text>
                                <Text style={styles.colDesc}>{item.procedure_name}</Text>
                                <Text style={styles.colRat}></Text>
                                <Text style={styles.colAmount}>{(item.cost || 0).toLocaleString()}</Text>
                            </View>
                        ))}
                        {/* Empty rows to fill space */}
                        {allPlanItems.length < 8 && [...Array(8 - allPlanItems.length)].map((_, i) => (
                            <View key={`empty-${i}`} style={styles.tableRow}>
                                <Text style={styles.colDate}></Text>
                                <Text style={styles.colTooth}></Text>
                                <Text style={styles.colCode}></Text>
                                <Text style={styles.colDesc}></Text>
                                <Text style={styles.colRat}></Text>
                                <Text style={styles.colAmount}></Text>
                            </View>
                        ))}
                    </View>

                    {/* Chart and Totals */}
                    <View style={styles.footerGrid}>
                        <View style={styles.chartBox}>
                            <Text style={{ fontSize: 8, fontWeight: 'bold', marginBottom: 10 }}>DENTAL CHART (darken treated teeth)</Text>
                            <View style={{ gap: 4 }}>
                                <View style={{ flexDirection: 'row', gap: 10 }}>
                                    {renderQuadrant([18, 17, 16, 15, 14, 13, 12, 11])}
                                    {renderQuadrant([21, 22, 23, 24, 25, 26, 27, 28])}
                                </View>
                                <View style={{ flexDirection: 'row', gap: 10 }}>
                                    {renderQuadrant([48, 47, 46, 45, 44, 43, 42, 41])}
                                    {renderQuadrant([31, 32, 33, 34, 35, 36, 37, 38])}
                                </View>
                            </View>
                        </View>
                        <View style={styles.totalBox}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                                <Text style={{ fontSize: 10, fontWeight: 'bold' }}>Total Fees :</Text>
                                <Text style={{ borderBottom: '1pt solid #0A1D37', minWidth: 60, textAlign: 'right' }}>{totalPlannedCost.toLocaleString()}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                <Text style={{ fontSize: 10, fontWeight: 'bold' }}>Amount Paid :</Text>
                                <Text style={{ borderBottom: '1pt solid #0A1D37', minWidth: 60, textAlign: 'right' }}>{(financialSummary.received || 0).toLocaleString()}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Signatures */}
                    <View style={styles.sigGrid}>
                        <View style={[styles.sigCol, { borderRight: '2pt solid #0A1D37' }]}>
                            <Text style={{ fontWeight: 'bold', marginBottom: 5 }}>Practitioner Stamp & Signature</Text>
                            <Text style={{ fontSize: 8, color: '#94a3b8' }}>Date: {dateStr}</Text>
                        </View>
                        <View style={[styles.sigCol, { borderRight: 'none' }]}>
                            <Text style={{ fontWeight: 'bold', marginBottom: 5 }}>Patient's Signature</Text>
                            <Text style={{ fontSize: 7, color: '#94a3b8' }}>I, the undersigned, certify the accuracy of the information provided on this sheet.</Text>
                            <Text style={{ fontSize: 8, color: '#94a3b8', marginTop: 10 }}>Date: ____/____/_______</Text>
                        </View>
                    </View>
                </View>
            </Page>
        </Document>
    );
};

export default InsurancePDF;
