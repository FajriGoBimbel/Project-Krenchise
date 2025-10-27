import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Store, Package, ClipboardList, DollarSign, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

const Dashboard = ({ onLogout }) => {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, analyticsRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`),
        axios.get(`${API}/dashboard/analytics`)
      ]);
      setStats(statsRes.data);
      setAnalytics(analyticsRes.data);
    } catch (error) {
      toast.error('Gagal memuat data dashboard');
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total UPC',
      value: stats?.total_upcs || 0,
      icon: Building2,
      color: 'from-[#FF6B35] to-[#FF9B66]',
      bg: 'bg-[#FF6B35]/10'
    },
    {
      title: 'Total Counter',
      value: stats?.total_counters || 0,
      icon: Store,
      color: 'from-[#FFB74D] to-[#FFA726]',
      bg: 'bg-[#FFB74D]/10'
    },
    {
      title: 'Total Items',
      value: stats?.total_items || 0,
      icon: Package,
      color: 'from-[#66BB6A] to-[#4CAF50]',
      bg: 'bg-[#66BB6A]/10'
    },
    {
      title: 'Pending Requests',
      value: stats?.pending_requests || 0,
      icon: ClipboardList,
      color: 'from-[#FFA726] to-[#FF9800]',
      bg: 'bg-[#FFA726]/10'
    },
    {
      title: 'Total Revenue',
      value: `Rp ${(stats?.total_revenue || 0).toLocaleString('id-ID')}`,
      icon: DollarSign,
      color: 'from-[#42A5F5] to-[#2196F3]',
      bg: 'bg-[#42A5F5]/10'
    },
  ];

  if (loading) {
    return (
      <Layout onLogout={onLogout}>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-[#FF6B35] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-[#6B4423]">Memuat dashboard...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout onLogout={onLogout}>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-[#2D1B12] mb-2">Dashboard</h1>
          <p className="text-[#6B4423]">Selamat datang di sistem manajemen Krenchise</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6" data-testid="stats-grid">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card key={index} className="card-hover glass-effect border-none shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                      <Icon className="w-6 h-6 text-[#FF6B35]" />
                    </div>
                  </div>
                  <p className="text-sm text-[#8B4513] mb-1">{stat.title}</p>
                  <p className="text-2xl font-bold text-[#2D1B12]">{stat.value}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Analytics Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Stock Requests by Status */}
          <Card className="glass-effect border-none shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-[#2D1B12]">Status Permintaan Stok</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analytics?.requests_by_status?.map((item, index) => {
                  const statusColors = {
                    pending: 'bg-[#FEF3C7] text-[#92400E]',
                    approved: 'bg-[#D1FAE5] text-[#065F46]',
                    rejected: 'bg-[#FEE2E2] text-[#991B1B]',
                    delivered: 'bg-[#DBEAFE] text-[#1E40AF]'
                  };
                  return (
                    <div key={index} className="flex items-center justify-between p-4 bg-white/60 rounded-xl">
                      <div className="flex items-center space-x-3">
                        <span className={`px-3 py-1 rounded-lg text-sm font-medium ${statusColors[item._id] || 'bg-gray-100'}`}>
                          {item._id}
                        </span>
                      </div>
                      <span className="text-2xl font-bold text-[#2D1B12]">{item.count}</span>
                    </div>
                  );
                })}
                {(!analytics?.requests_by_status || analytics.requests_by_status.length === 0) && (
                  <p className="text-center text-[#8B4513] py-8">Belum ada data permintaan</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Top Items */}
          <Card className="glass-effect border-none shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-[#2D1B12]">Item Paling Banyak Diminta</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analytics?.top_items?.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-4 bg-white/60 rounded-xl">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF6B35] to-[#FF9B66] flex items-center justify-center text-white font-bold">
                        {index + 1}
                      </div>
                      <span className="font-medium text-[#2D1B12]">{item.name}</span>
                    </div>
                    <span className="text-lg font-bold text-[#FF6B35]">{item.quantity}</span>
                  </div>
                ))}
                {(!analytics?.top_items || analytics.top_items.length === 0) && (
                  <p className="text-center text-[#8B4513] py-8">Belum ada data item</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions */}
        <Card className="glass-effect border-none shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-[#2D1B12]">Transaksi Terbaru</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#FFB380]/30">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-[#8B4513]">Tanggal</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-[#8B4513]">Dari</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-[#8B4513]">Ke</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-[#8B4513]">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.recent_transactions?.map((trans, index) => (
                    <tr key={index} className="border-b border-[#FFB380]/20 hover:bg-white/40 transition-colors">
                      <td className="py-3 px-4 text-sm text-[#2D1B12]">
                        {new Date(trans.date).toLocaleDateString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-sm text-[#2D1B12]">{trans.from_name}</td>
                      <td className="py-3 px-4 text-sm text-[#2D1B12]">{trans.to_name}</td>
                      <td className="py-3 px-4 text-sm text-right font-semibold text-[#FF6B35]">
                        Rp {trans.total_amount.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(!stats?.recent_transactions || stats.recent_transactions.length === 0) && (
                <p className="text-center text-[#8B4513] py-8">Belum ada transaksi</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Dashboard;
