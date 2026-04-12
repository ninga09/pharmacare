import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Download, Plus, Filter, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'

const TransactionsPage = () => {
    const transactions = [
        { id: 'INV-001', patient: 'David Kamau', date: '2026-03-18', amount: 'KES 4,000', method: 'M-Pesa', status: 'Paid' },
        { id: 'INV-002', patient: 'Lilian Atieno', date: '2026-03-18', amount: 'KES 7,500', method: 'Insurance', status: 'Pending' },
        { id: 'INV-003', patient: 'Samuel Mutua', date: '2026-03-17', amount: 'KES 2,000', method: 'Cash', status: 'Paid' },
    ]

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Finance & Invoices</h1>
                    <p className="text-gray-500">Track clinic revenue, payments, and KRA compliance.</p>
                </div>
                <div className="flex gap-3">
                    <Button variant="outline" className="flex items-center gap-2">
                        <Download size={18} />
                        Export Report
                    </Button>
                    <Button className="flex items-center gap-2">
                        <Plus size={18} />
                        New Invoice
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-white">
                    <CardHeader className="pb-2">
                        <p className="text-sm text-gray-500 font-medium">Today's Revenue</p>
                        <CardTitle className="text-2xl font-bold">KES 13,500</CardTitle>
                    </CardHeader>
                </Card>
                <Card className="bg-white">
                    <CardHeader className="pb-2">
                        <p className="text-sm text-gray-500 font-medium">Pending Payments</p>
                        <CardTitle className="text-2xl font-bold text-orange-600">KES 45,200</CardTitle>
                    </CardHeader>
                </Card>
                <Card className="bg-white border-green-200">
                    <CardHeader className="pb-2">
                        <p className="text-sm text-gray-500 font-medium">eTIMS Synced (March)</p>
                        <CardTitle className="text-2xl font-bold text-green-600">98.5%</CardTitle>
                    </CardHeader>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <Input placeholder="Search invoice, patient..." className="pl-10" />
                        </div>
                        <Button variant="outline" className="flex items-center gap-2">
                            <Filter size={18} />
                            Filters
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Invoice ID</TableHead>
                                <TableHead>Patient</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Method</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transactions.map((tx) => (
                                <TableRow key={tx.id}>
                                    <TableCell className="font-medium">{tx.id}</TableCell>
                                    <TableCell>{tx.patient}</TableCell>
                                    <TableCell>{tx.date}</TableCell>
                                    <TableCell className="font-semibold">{tx.amount}</TableCell>
                                    <TableCell>{tx.method}</TableCell>
                                    <TableCell>
                                        <span className={`px-2 py-1 rounded text-xs font-semibold ${tx.status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                                            }`}>
                                            {tx.status}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="sm">View PDF</Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}

export default TransactionsPage
