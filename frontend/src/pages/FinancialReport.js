import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, TrendingUp, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';

const FinancialReport = ({ onLogout }) => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport();
  }, []);

  const fetchReport = async () => {
    try {
      const response = await axios.get(`${API}/reports/financial`);
      setReport(response.data);
    } catch (error) {
      toast.error('Gagal memuat laporan keuangan');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout onLogout={onLogout}>
        <div className="flex items-center justify-center h-96">
          <div className="w-16 h-16 border-4 border-[#FF6B35] border-t-transparent rounded-full animate-spin"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout onLogout={onLogout}>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-bold text-[#2D1B12] mb-2">Laporan Keuangan</h1>
          <p className="text-[#6B4423]">Ringkasan keuangan dan transaksi</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="card-hover glass-effect border-none shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-[#D1FAE5] flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-[#065F46]" />
                </div>
              </div>
              <p className="text-sm text-[#8B4513] mb-1">Total Pemasukan</p>
              <p className="text-2xl font-bold text-[#2D1B12]">
                Rp {(report?.total_income || 0).toLocaleString('id-ID')}
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover glass-effect border-none shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-[#FEE2E2] flex items-center justify-center">
                  <TrendingDown className="w-6 h-6 text-[#991B1B]" />
                </div>
              </div>
              <p className="text-sm text-[#8B4513] mb-1">Total Pengeluaran</p>
              <p className="text-2xl font-bold text-[#2D1B12]">
                Rp {(report?.total_expense || 0).toLocaleString('id-ID')}
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover glass-effect border-none shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-[#DBEAFE] flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-[#1E40AF]" />
                </div>
              </div>
              <p className="text-sm text-[#8B4513] mb-1">Keuntungan Bersih</p>
              <p className="text-2xl font-bold text-[#2D1B12]">
                Rp {(report?.net_profit || 0).toLocaleString('id-ID')}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="glass-effect border-none shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-[#2D1B12]">Riwayat Transaksi</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#FFB380]/30">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-[#8B4513]">Tanggal</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-[#8B4513]">Tipe</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-[#8B4513]">Dari</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-[#8B4513]">Ke</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-[#8B4513]">Items</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-[#8B4513]">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {report?.transactions?.map((trans, index) => (
                    <tr key={index} className="border-b border-[#FFB380]/20 hover:bg-white/40 transition-colors">
                      <td className="py-3 px-4 text-sm text-[#2D1B12]">
                        {new Date(trans.date).toLocaleDateString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                          trans.type === 'sale' ? 'bg-[#D1FAE5] text-[#065F46]' : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}>
                          {trans.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-[#2D1B12]">{trans.from_name}</td>
                      <td className="py-3 px-4 text-sm text-[#2D1B12]">{trans.to_name}</td>
                      <td className="py-3 px-4 text-sm text-[#2D1B12]">
                        {trans.items.map(item => item.item_name).join(', ')}
                      </td>
                      <td className="py-3 px-4 text-sm text-right font-semibold text-[#FF6B35]">
                        Rp {trans.total_amount.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(!report?.transactions || report.transactions.length === 0) && (
                <p className="text-center text-[#8B4513] py-8">Belum ada transaksi</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default FinancialReport;
