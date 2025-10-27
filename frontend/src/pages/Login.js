import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { ChefHat, Mail, Lock, LogIn } from 'lucide-react';

const Login = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    role: 'staff_counter'
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const payload = isLogin 
        ? { email: formData.email, password: formData.password }
        : formData;

      const response = await axios.post(`${API}${endpoint}`, payload);
      
      onLogin(response.data.access_token, response.data.user);
      toast.success(isLogin ? 'Login berhasil!' : 'Registrasi berhasil!');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{background: 'linear-gradient(135deg, #FFF5E6 0%, #FFE4CC 100%)'}}>
      <div className="w-full max-w-6xl grid md:grid-cols-2 gap-8 items-center">
        {/* Left side - Branding */}
        <div className="hidden md:block space-y-6 fade-in">
          <div className="flex items-center space-x-3">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FF6B35] to-[#FF9B66] flex items-center justify-center shadow-lg">
              <ChefHat className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-[#2D1B12]">Krenchise</h1>
              <p className="text-[#8B4513]">Fried Chicken Management</p>
            </div>
          </div>
          <div className="space-y-4">
            <h2 className="text-3xl font-bold text-[#2D1B12]">Kelola Bisnis Franchise dengan Mudah</h2>
            <p className="text-lg text-[#6B4423]">
              Sistem manajemen lengkap untuk UPC Pusat, UPC Cabang, dan Counter Anda
            </p>
            <div className="space-y-3 pt-4">
              <div className="flex items-center space-x-3 p-3 bg-white/60 rounded-xl backdrop-blur-sm">
                <div className="w-10 h-10 rounded-lg bg-[#FF6B35]/20 flex items-center justify-center">
                  <span className="text-[#FF6B35] font-bold">1</span>
                </div>
                <p className="text-[#2D1B12]">Manajemen stok real-time</p>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-white/60 rounded-xl backdrop-blur-sm">
                <div className="w-10 h-10 rounded-lg bg-[#FF6B35]/20 flex items-center justify-center">
                  <span className="text-[#FF6B35] font-bold">2</span>
                </div>
                <p className="text-[#2D1B12]">Approval sistem otomatis</p>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-white/60 rounded-xl backdrop-blur-sm">
                <div className="w-10 h-10 rounded-lg bg-[#FF6B35]/20 flex items-center justify-center">
                  <span className="text-[#FF6B35] font-bold">3</span>
                </div>
                <p className="text-[#2D1B12]">Laporan keuangan & performa</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right side - Login Form */}
        <Card className="glass-effect border-none shadow-2xl fade-in" data-testid="login-card">
          <CardHeader className="space-y-1">
            <CardTitle className="text-3xl font-bold text-[#2D1B12]">
              {isLogin ? 'Selamat Datang' : 'Daftar Akun'}
            </CardTitle>
            <CardDescription className="text-[#6B4423]">
              {isLogin ? 'Masuk ke dashboard Krenchise Anda' : 'Buat akun baru untuk memulai'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-[#2D1B12]">Nama Lengkap</Label>
                  <Input
                    id="name"
                    data-testid="name-input"
                    placeholder="Masukkan nama lengkap"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required={!isLogin}
                    className="border-[#FFB380]/30 focus:border-[#FF6B35]"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email" className="text-[#2D1B12]">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8B4513]" />
                  <Input
                    id="email"
                    data-testid="email-input"
                    type="email"
                    placeholder="admin@krenchise.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    className="pl-10 border-[#FFB380]/30 focus:border-[#FF6B35]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-[#2D1B12]">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8B4513]" />
                  <Input
                    id="password"
                    data-testid="password-input"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                    className="pl-10 border-[#FFB380]/30 focus:border-[#FF6B35]"
                  />
                </div>
              </div>

              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="role" className="text-[#2D1B12]">Role</Label>
                  <select
                    id="role"
                    data-testid="role-select"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-[#FFB380]/30 focus:border-[#FF6B35] focus:outline-none focus:ring-1 focus:ring-[#FF6B35] bg-white"
                  >
                    <option value="admin_pusat">Admin Pusat</option>
                    <option value="admin_upc">Admin UPC</option>
                    <option value="staff_counter">Staff Counter</option>
                  </select>
                </div>
              )}

              <Button
                type="submit"
                data-testid="submit-button"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white font-semibold py-6 rounded-xl shadow-lg btn-hover"
              >
                {loading ? (
                  'Loading...'
                ) : (
                  <>
                    <LogIn className="w-5 h-5 mr-2" />
                    {isLogin ? 'Masuk' : 'Daftar'}
                  </>
                )}
              </Button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  data-testid="toggle-auth-button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-[#FF6B35] hover:text-[#FF5722] font-medium transition-colors"
                >
                  {isLogin ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;
