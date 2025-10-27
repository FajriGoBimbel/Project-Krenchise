import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Edit, Trash2, Store } from 'lucide-react';
import { toast } from 'sonner';

const MasterCounter = ({ onLogout }) => {
  const [counters, setCounters] = useState([]);
  const [upcs, setUpcs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentCounter, setCurrentCounter] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    upc_id: '',
    address: '',
    phone: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [countersRes, upcsRes] = await Promise.all([
        axios.get(`${API}/counters`),
        axios.get(`${API}/upcs`)
      ]);
      setCounters(countersRes.data);
      setUpcs(upcsRes.data);
    } catch (error) {
      toast.error('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editMode) {
        await axios.put(`${API}/counters/${currentCounter.id}`, formData);
        toast.success('Counter berhasil diupdate');
      } else {
        await axios.post(`${API}/counters`, formData);
        toast.success('Counter berhasil ditambahkan');
      }
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Terjadi kesalahan');
    }
  };

  const handleEdit = (counter) => {
    setCurrentCounter(counter);
    setFormData({
      name: counter.name,
      upc_id: counter.upc_id,
      address: counter.address,
      phone: counter.phone
    });
    setEditMode(true);
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Yakin ingin menghapus Counter ini?')) {
      try {
        await axios.delete(`${API}/counters/${id}`);
        toast.success('Counter berhasil dihapus');
        fetchData();
      } catch (error) {
        toast.error('Gagal menghapus Counter');
      }
    }
  };

  const resetForm = () => {
    setFormData({ name: '', upc_id: '', address: '', phone: '' });
    setEditMode(false);
    setCurrentCounter(null);
  };

  const getUPCName = (upcId) => {
    const upc = upcs.find(u => u.id === upcId);
    return upc?.name || 'Unknown';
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-[#2D1B12] mb-2">Master Counter</h1>
            <p className="text-[#6B4423]">Kelola Counter dari setiap UPC</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white btn-hover" data-testid="add-counter-button">
                <Plus className="w-5 h-5 mr-2" />
                Tambah Counter
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-effect border-none">
              <DialogHeader>
                <DialogTitle className="text-2xl font-bold text-[#2D1B12]">
                  {editMode ? 'Edit Counter' : 'Tambah Counter Baru'}
                </DialogTitle>
                <DialogDescription className="text-[#6B4423]">
                  Isi informasi Counter di bawah ini
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4" data-testid="counter-form">
                <div className="space-y-2">
                  <Label htmlFor="name">Nama Counter</Label>
                  <Input
                    id="name"
                    data-testid="counter-name-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="Contoh: Counter Sudirman 1"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="upc_id">UPC Induk</Label>
                  <select
                    id="upc_id"
                    data-testid="counter-upc-select"
                    value={formData.upc_id}
                    onChange={(e) => setFormData({ ...formData, upc_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-gray-300 focus:border-[#FF6B35] focus:outline-none focus:ring-1 focus:ring-[#FF6B35]"
                    required
                  >
                    <option value="">Pilih UPC</option>
                    {upcs.map(upc => (
                      <option key={upc.id} value={upc.id}>{upc.name} ({upc.type})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Alamat</Label>
                  <Input
                    id="address"
                    data-testid="counter-address-input"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    required
                    placeholder="Alamat lengkap Counter"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Telepon</Label>
                  <Input
                    id="phone"
                    data-testid="counter-phone-input"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                    placeholder="08xx xxxx xxxx"
                  />
                </div>
                <Button type="submit" data-testid="counter-submit-button" className="w-full bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white">
                  {editMode ? 'Update' : 'Tambah'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="counter-grid">
          {counters.map((counter) => (
            <Card key={counter.id} className="card-hover glass-effect border-none shadow-lg">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#66BB6A] to-[#4CAF50] flex items-center justify-center">
                      <Store className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold text-[#2D1B12]">{counter.name}</CardTitle>
                      <span className="inline-block mt-1 text-xs text-[#8B4513]">
                        {getUPCName(counter.upc_id)}
                      </span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 mb-4">
                  <p className="text-sm text-[#6B4423]">
                    <span className="font-medium">Alamat:</span> {counter.address}
                  </p>
                  <p className="text-sm text-[#6B4423]">
                    <span className="font-medium">Telepon:</span> {counter.phone}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <Button
                    onClick={() => handleEdit(counter)}
                    data-testid={`edit-counter-${counter.id}`}
                    variant="outline"
                    className="flex-1 border-[#FF6B35] text-[#FF6B35] hover:bg-[#FF6B35] hover:text-white"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    onClick={() => handleDelete(counter.id)}
                    data-testid={`delete-counter-${counter.id}`}
                    variant="outline"
                    className="flex-1 border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Hapus
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {counters.length === 0 && (
          <Card className="glass-effect border-none shadow-lg">
            <CardContent className="py-16 text-center">
              <Store className="w-16 h-16 mx-auto mb-4 text-[#FFB380]" />
              <h3 className="text-xl font-semibold text-[#2D1B12] mb-2">Belum ada Counter</h3>
              <p className="text-[#6B4423]">Klik tombol Tambah Counter untuk mulai menambahkan data</p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default MasterCounter;
