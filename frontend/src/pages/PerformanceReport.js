import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Store, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

const PerformanceReport = ({ onLogout }) => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport();
  }, []);

  const fetchReport = async () => {
    try {
      const response = await axios.get(`${API}/reports/performance`);
      setReport(response.data);
    } catch (error) {
      toast.error('Gagal memuat laporan performa');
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
          <h1 className="text-4xl font-bold text-[#2D1B12] mb-2">Laporan Performa</h1>
          <p className="text-[#6B4423]">Ranking dan statistik performa counter</p>
        </div>

        <Card className="glass-effect border-none shadow-lg">
          <CardHeader>
            <div className="flex items-center space-x-3">
              <Trophy className="w-8 h-8 text-[#FFB74D]" />
              <CardTitle className="text-2xl font-bold text-[#2D1B12]">Top 10 Counter Terbaik</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {report?.top_counters?.map((counter, index) => {
                const isTopThree = index < 3;
                const medalColors = ['from-[#FFD700] to-[#FFA500]', 'from-[#C0C0C0] to-[#A8A8A8]', 'from-[#CD7F32] to-[#8B4513]'];
                return (
                  <div key={counter.counter_id} className={`p-6 rounded-2xl ${
                    isTopThree ? 'bg-gradient-to-r ' + medalColors[index] : 'bg-white/60'
                  } backdrop-blur-sm card-hover`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                          isTopThree ? 'bg-white/80' : 'bg-gradient-to-br from-[#FF6B35] to-[#FF9B66]'
                        }`}>
                          {isTopThree ? (
                            <Trophy className="w-8 h-8 text-[#FF6B35]" />
                          ) : (
                            <Store className="w-8 h-8 text-white" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className={`text-2xl font-bold ${
                              isTopThree ? 'text-white' : 'text-[#FF6B35]'
                            }`}>#{index + 1}</span>
                            <h3 className={`text-xl font-bold ${
                              isTopThree ? 'text-white' : 'text-[#2D1B12]'
                            }`}>{counter.counter_name}</h3>
                          </div>
                          <p className={`text-sm mt-1 ${
                            isTopThree ? 'text-white/90' : 'text-[#6B4423]'
                          }`}>
                            {counter.total_transactions} transaksi
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-xs mb-1 ${
                          isTopThree ? 'text-white/80' : 'text-[#8B4513]'
                        }`}>Total Nilai</p>
                        <p className={`text-2xl font-bold ${
                          isTopThree ? 'text-white' : 'text-[#FF6B35]'
                        }`}>
                          Rp {counter.total_amount.toLocaleString('id-ID')}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {(!report?.top_counters || report.top_counters.length === 0) && (
              <div className="text-center py-16">
                <TrendingUp className="w-16 h-16 mx-auto mb-4 text-[#FFB380]" />
                <h3 className="text-xl font-semibold text-[#2D1B12] mb-2">Belum ada data performa</h3>
                <p className="text-[#6B4423]">Data akan muncul setelah ada transaksi</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default PerformanceReport;
