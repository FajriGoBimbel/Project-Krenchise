import { useState, useEffect } from 'react';
import axios from 'axios';
import { API, getCurrentUser } from '@/App';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, CheckCircle, XCircle, Truck, Clock } from 'lucide-react';
import { toast } from 'sonner';

const StockRequests = ({ onLogout }) => {
  const user = getCurrentUser();
  const [requests, setRequests] = useState([]);
  const [items, setItems] = useState([]);
  const [upcs, setUpcs] = useState([]);
  const [counters, setCounters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedItems, setSelectedItems] = useState([{ item_id: '', quantity: 1 }]);
  const [formData, setFormData] = useState({
    from_type: 'counter',
    from_id: '',
    to_id: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [requestsRes, itemsRes, upcsRes, countersRes] = await Promise.all([
        axios.get(`${API}/stock-requests`),
        axios.get(`${API}/items`),
        axios.get(`${API}/upcs`),
        axios.get(`${API}/counters`)
      ]);
      setRequests(requestsRes.data);
      setItems(itemsRes.data);
      setUpcs(upcsRes.data);
      setCounters(countersRes.data);
    } catch (error) {
      toast.error('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const itemsWithDetails = selectedItems.map(si => {
        const item = items.find(i => i.id === si.item_id);
        return {
          item_id: si.item_id,
          item_name: item?.name || '',
          quantity: parseInt(si.quantity),
          unit: item?.unit || ''
        };
      });

      const payload = {
        ...formData,
        items: itemsWithDetails
      };

      await axios.post(`${API}/stock-requests`, payload);
      toast.success('Permintaan stok berhasil dibuat');
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Terjadi kesalahan');
    }
  };

  const handleApprove = async (id) => {
    try {
      await axios.put(`${API}/stock-requests/${id}/approve`);
      toast.success('Permintaan disetujui');
      fetchData();
    } catch (error) {
      toast.error('Gagal menyetujui permintaan');
    }
  };

  const handleReject = async (id) => {
    const notes = prompt('Alasan penolakan:');
    try {
      await axios.put(`${API}/stock-requests/${id}/reject?notes=${encodeURIComponent(notes || '')}`);
      toast.success('Permintaan ditolak');
      fetchData();
    } catch (error) {
      toast.error('Gagal menolak permintaan');
    }
  };

  const handleDeliver = async (id) => {
    try {
      await axios.put(`${API}/stock-requests/${id}/deliver`);
      toast.success('Stok berhasil dikirim');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal mengirim stok');
    }
  };

  const addItemField = () => {
    setSelectedItems([...selectedItems, { item_id: '', quantity: 1 }]);
  };

  const removeItemField = (index) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setFormData({ from_type: 'counter', from_id: '', to_id: '', notes: '' });
    setSelectedItems([{ item_id: '', quantity: 1 }]);
  };

  const filterRequests = (status) => {
    return requests.filter(r => r.status === status);
  };

  const renderRequestCard = (request) => {
    const statusConfig = {
      pending: { color: 'status-pending', icon: Clock },
      approved: { color: 'status-approved', icon: CheckCircle },
      rejected: { color: 'status-rejected', icon: XCircle },
      delivered: { color: 'status-delivered', icon: Truck }
    };
    const config = statusConfig[request.status];
    const Icon = config.icon;

    return (
      <Card key={request.id} className="card-hover glass-effect border-none shadow-lg">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Icon className="w-5 h-5 text-[#FF6B35]" />
                <CardTitle className="text-lg font-bold text-[#2D1B12]">{request.from_name}</CardTitle>
              </div>
              <p className="text-sm text-[#8B4513]">Kepada: {request.to_name}</p>
              <span className={`inline-block px-3 py-1 rounded-lg text-xs font-medium ${config.color}`}>
                {request.status.toUpperCase()}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-[#2D1B12] mb-2">Items:</p>
              {request.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-sm text-[#6B4423] py-1 px-3 bg-white/40 rounded-lg mb-1">
                  <span>{item.item_name}</span>
                  <span className="font-semibold">{item.quantity} {item.unit}</span>
                </div>
              ))}
            </div>
            {request.notes && (
              <p className="text-sm text-[#8B4513]"><span className="font-medium">Catatan:</span> {request.notes}</p>
            )}
            <p className="text-xs text-[#8B4513]">
              {new Date(request.created_at).toLocaleString('id-ID')}
            </p>

            {request.status === 'pending' && (
              <div className="flex space-x-2 pt-2">
                <Button
                  onClick={() => handleApprove(request.id)}
                  data-testid={`approve-request-${request.id}`}
                  className="flex-1 bg-gradient-to-r from-[#66BB6A] to-[#4CAF50] hover:from-[#4CAF50] hover:to-[#388E3C] text-white"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Setuju
                </Button>
                <Button
                  onClick={() => handleReject(request.id)}
                  data-testid={`reject-request-${request.id}`}
                  variant="outline"
                  className="flex-1 border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Tolak
                </Button>
              </div>
            )}

            {request.status === 'approved' && (
              <Button
                onClick={() => handleDeliver(request.id)}
                data-testid={`deliver-request-${request.id}`}
                className="w-full bg-gradient-to-r from-[#42A5F5] to-[#2196F3] hover:from-[#2196F3] hover:to-[#1976D2] text-white"
              >
                <Truck className="w-4 h-4 mr-2" />
                Kirim Stok
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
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
            <h1 className="text-4xl font-bold text-[#2D1B12] mb-2">Permintaan Stok</h1>
            <p className="text-[#6B4423]">Kelola permintaan dan pengiriman stok</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white btn-hover" data-testid="create-request-button">
                <Plus className="w-5 h-5 mr-2" />
                Buat Permintaan
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-effect border-none max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-2xl font-bold text-[#2D1B12]">Buat Permintaan Stok</DialogTitle>
                <DialogDescription className="text-[#6B4423]">
                  Isi detail permintaan stok Anda
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4" data-testid="request-form">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="from-type">Tipe Peminta</Label>
                    <select
                      id="from-type"
                      data-testid="request-from-type-select"
                      value={formData.from_type}
                      onChange={(e) => setFormData({ ...formData, from_type: e.target.value, from_id: '' })}
                      className="w-full px-3 py-2 rounded-md border border-gray-300 focus:border-[#FF6B35] focus:outline-none focus:ring-1 focus:ring-[#FF6B35]"
                    >
                      <option value="counter">Counter</option>
                      <option value="upc">UPC</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="from-id">Dari</Label>
                    <select
                      id="from-id"
                      data-testid="request-from-select"
                      value={formData.from_id}
                      onChange={(e) => setFormData({ ...formData, from_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-md border border-gray-300 focus:border-[#FF6B35] focus:outline-none focus:ring-1 focus:ring-[#FF6B35]"
                      required
                    >
                      <option value="">Pilih {formData.from_type === 'counter' ? 'Counter' : 'UPC'}</option>
                      {(formData.from_type === 'counter' ? counters : upcs).map(item => (
                        <option key={item.id} value={item.id}>{item.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="to-id">Kepada UPC</Label>
                  <select
                    id="to-id"
                    data-testid="request-to-select"
                    value={formData.to_id}
                    onChange={(e) => setFormData({ ...formData, to_id: e.target.value })}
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
                  <Label>Items yang Diminta</Label>
                  {selectedItems.map((si, index) => (
                    <div key={index} className="flex gap-2">
                      <select
                        value={si.item_id}
                        data-testid={`request-item-select-${index}`}
                        onChange={(e) => {
                          const newItems = [...selectedItems];
                          newItems[index].item_id = e.target.value;
                          setSelectedItems(newItems);
                        }}
                        className="flex-1 px-3 py-2 rounded-md border border-gray-300 focus:border-[#FF6B35] focus:outline-none focus:ring-1 focus:ring-[#FF6B35]"
                        required
                      >
                        <option value="">Pilih Item</option>
                        {items.map(item => (
                          <option key={item.id} value={item.id}>{item.name} ({item.unit})</option>
                        ))}
                      </select>
                      <Input
                        type="number"
                        data-testid={`request-quantity-input-${index}`}
                        min="1"
                        value={si.quantity}
                        onChange={(e) => {
                          const newItems = [...selectedItems];
                          newItems[index].quantity = e.target.value;
                          setSelectedItems(newItems);
                        }}
                        className="w-24"
                        placeholder="Qty"
                        required
                      />
                      {selectedItems.length > 1 && (
                        <Button
                          type="button"
                          onClick={() => removeItemField(index)}
                          variant="outline"
                          className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                        >
                          Hapus
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    data-testid="add-item-field-button"
                    onClick={addItemField}
                    variant="outline"
                    className="w-full border-[#FF6B35] text-[#FF6B35] hover:bg-[#FF6B35] hover:text-white"
                  >
                    + Tambah Item
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Catatan (opsional)</Label>
                  <Input
                    id="notes"
                    data-testid="request-notes-input"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Tambahkan catatan..."
                  />
                </div>

                <Button type="submit" data-testid="request-submit-button" className="w-full bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white">
                  Kirim Permintaan
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="pending" className="w-full">
          <TabsList className="grid w-full max-w-2xl grid-cols-4 glass-effect">
            <TabsTrigger value="pending" data-testid="pending-tab">
              Pending ({filterRequests('pending').length})
            </TabsTrigger>
            <TabsTrigger value="approved" data-testid="approved-tab">
              Approved ({filterRequests('approved').length})
            </TabsTrigger>
            <TabsTrigger value="delivered" data-testid="delivered-tab">
              Delivered ({filterRequests('delivered').length})
            </TabsTrigger>
            <TabsTrigger value="rejected" data-testid="rejected-tab">
              Rejected ({filterRequests('rejected').length})
            </TabsTrigger>
          </TabsList>

          {['pending', 'approved', 'delivered', 'rejected'].map(status => (
            <TabsContent key={status} value={status} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filterRequests(status).map(request => renderRequestCard(request))}
              </div>
              {filterRequests(status).length === 0 && (
                <Card className="glass-effect border-none shadow-lg">
                  <CardContent className="py-16 text-center">
                    <Clock className="w-16 h-16 mx-auto mb-4 text-[#FFB380]" />
                    <h3 className="text-xl font-semibold text-[#2D1B12] mb-2">Tidak ada permintaan</h3>
                    <p className="text-[#6B4423]">Belum ada permintaan dengan status {status}</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </Layout>
  );
};

export default StockRequests;
