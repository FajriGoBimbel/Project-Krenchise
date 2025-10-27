import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Edit, Trash2, Building2 } from 'lucide-react';
import { toast } from 'sonner';

const MasterUPC = ({ onLogout }) => {
  const [upcs, setUpcs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentUPC, setCurrentUPC] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'non_pusat',
    address: '',
    phone: ''
  });

  useEffect(() => {
    fetchUPCs();
  }, []);

  const fetchUPCs = async () => {
    try {
      const response = await axios.get(`${API}/upcs`);
      setUpcs(response.data);
    } catch (error) {
      toast.error('Gagal memuat data UPC');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editMode) {
        await axios.put(`${API}/upcs/${currentUPC.id}`, formData);
        toast.success('UPC berhasil diupdate');
      } else {
        await axios.post(`${API}/upcs`, formData);
        toast.success('UPC berhasil ditambahkan');
      }
      setDialogOpen(false);
      resetForm();
      fetchUPCs();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Terjadi kesalahan');
    }
  };

  const handleEdit = (upc) => {
    setCurrentUPC(upc);
    setFormData({
      name: upc.name,
      type: upc.type,
      address: upc.address,
      phone: upc.phone
    });
    setEditMode(true);
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Yakin ingin menghapus UPC ini?')) {
      try {
        await axios.delete(`${API}/upcs/${id}`);
        toast.success('UPC berhasil dihapus');
        fetchUPCs();
      } catch (error) {
        toast.error('Gagal menghapus UPC');
      }
    }
  };

  const resetForm = () => {
    setFormData({ name: '', type: 'non_pusat', address: '', phone: '' });
    setEditMode(false);
    setCurrentUPC(null);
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
            <h1 className="text-4xl font-bold text-[#2D1B12] mb-2">Master UPC</h1>
            <p className="text-[#6B4423]">Kelola Unit Pengelolaan Cabang</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white btn-hover" data-testid="add-upc-button">
                <Plus className="w-5 h-5 mr-2" />
                Tambah UPC
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-effect border-none">
              <DialogHeader>
                <DialogTitle className="text-2xl font-bold text-[#2D1B12]">
                  {editMode ? 'Edit UPC' : 'Tambah UPC Baru'}
                </DialogTitle>
                <DialogDescription className="text-[#6B4423]">
                  Isi informasi UPC di bawah ini
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4" data-testid="upc-form">
                <div className="space-y-2">
                  <Label htmlFor="name">Nama UPC</Label>
                  <Input
                    id="name"
                    data-testid="upc-name-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="Contoh: UPC Jakarta Pusat"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">Tipe UPC</Label>
                  <select
                    id="type"
                    data-testid="upc-type-select"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-gray-300 focus:border-[#FF6B35] focus:outline-none focus:ring-1 focus:ring-[#FF6B35]"
                  >
                    <option value="pusat">Pusat</option>
                    <option value="non_pusat">Non Pusat</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Alamat</Label>
                  <Input
                    id="address"
                    data-testid="upc-address-input"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    required
                    placeholder="Alamat lengkap UPC"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Telepon</Label>
                  <Input
                    id="phone"
                    data-testid="upc-phone-input"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                    placeholder="08xx xxxx xxxx"
                  />
                </div>
                <Button type="submit" data-testid="upc-submit-button" className="w-full bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white">
                  {editMode ? 'Update' : 'Tambah'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="upc-grid">
          {upcs.map((upc) => (
            <Card key={upc.id} className="card-hover glass-effect border-none shadow-lg">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      upc.type === 'pusat' 
                        ? 'bg-gradient-to-br from-[#FFB74D] to-[#FFA726]' 
                        : 'bg-gradient-to-br from-[#FF6B35] to-[#FF9B66]'
                    }`}>
                      <Building2 className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold text-[#2D1B12]">{upc.name}</CardTitle>
                      <span className={`inline-block mt-1 px-2 py-1 rounded-lg text-xs font-medium ${
                        upc.type === 'pusat' 
                          ? 'bg-[#FEF3C7] text-[#92400E]' 
                          : 'bg-[#DBEAFE] text-[#1E40AF]'
                      }`}>
                        {upc.type === 'pusat' ? 'PUSAT' : 'NON PUSAT'}
                      </span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 mb-4">
                  <p className="text-sm text-[#6B4423]">
                    <span className="font-medium">Alamat:</span> {upc.address}
                  </p>
                  <p className="text-sm text-[#6B4423]">
                    <span className="font-medium">Telepon:</span> {upc.phone}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <Button
                    onClick={() => handleEdit(upc)}
                    data-testid={`edit-upc-${upc.id}`}
                    variant="outline"
                    className="flex-1 border-[#FF6B35] text-[#FF6B35] hover:bg-[#FF6B35] hover:text-white"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    onClick={() => handleDelete(upc.id)}
                    data-testid={`delete-upc-${upc.id}`}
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

        {upcs.length === 0 && (
          <Card className="glass-effect border-none shadow-lg">
            <CardContent className="py-16 text-center">
              <Building2 className="w-16 h-16 mx-auto mb-4 text-[#FFB380]" />
              <h3 className="text-xl font-semibold text-[#2D1B12] mb-2">Belum ada UPC</h3>
              <p className="text-[#6B4423]">Klik tombol Tambah UPC untuk mulai menambahkan data</p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default MasterUPC;
