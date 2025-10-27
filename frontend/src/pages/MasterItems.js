import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '@/App';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Edit, Trash2, Package, Folder } from 'lucide-react';
import { toast } from 'sonner';

const MasterItems = ({ onLogout }) => {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);
  const [itemFormData, setItemFormData] = useState({
    name: '',
    category_id: '',
    unit: '',
    base_price: '',
    description: '',
    min_stock: 10
  });
  const [catFormData, setCatFormData] = useState({
    name: '',
    description: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [itemsRes, catsRes] = await Promise.all([
        axios.get(`${API}/items`),
        axios.get(`${API}/categories`)
      ]);
      setItems(itemsRes.data);
      setCategories(catsRes.data);
    } catch (error) {
      toast.error('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  const handleItemSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...itemFormData,
        base_price: parseFloat(itemFormData.base_price),
        min_stock: parseInt(itemFormData.min_stock)
      };
      if (editMode) {
        await axios.put(`${API}/items/${currentItem.id}`, payload);
        toast.success('Item berhasil diupdate');
      } else {
        await axios.post(`${API}/items`, payload);
        toast.success('Item berhasil ditambahkan');
      }
      setDialogOpen(false);
      resetItemForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Terjadi kesalahan');
    }
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/categories`, catFormData);
      toast.success('Kategori berhasil ditambahkan');
      setCatDialogOpen(false);
      setCatFormData({ name: '', description: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Terjadi kesalahan');
    }
  };

  const handleEdit = (item) => {
    setCurrentItem(item);
    setItemFormData({
      name: item.name,
      category_id: item.category_id,
      unit: item.unit,
      base_price: item.base_price.toString(),
      description: item.description,
      min_stock: item.min_stock
    });
    setEditMode(true);
    setDialogOpen(true);
  };

  const handleDeleteItem = async (id) => {
    if (window.confirm('Yakin ingin menghapus Item ini?')) {
      try {
        await axios.delete(`${API}/items/${id}`);
        toast.success('Item berhasil dihapus');
        fetchData();
      } catch (error) {
        toast.error('Gagal menghapus Item');
      }
    }
  };

  const handleDeleteCategory = async (id) => {
    if (window.confirm('Yakin ingin menghapus Kategori ini?')) {
      try {
        await axios.delete(`${API}/categories/${id}`);
        toast.success('Kategori berhasil dihapus');
        fetchData();
      } catch (error) {
        toast.error('Gagal menghapus Kategori');
      }
    }
  };

  const resetItemForm = () => {
    setItemFormData({ name: '', category_id: '', unit: '', base_price: '', description: '', min_stock: 10 });
    setEditMode(false);
    setCurrentItem(null);
  };

  const getCategoryName = (catId) => {
    const cat = categories.find(c => c.id === catId);
    return cat?.name || 'Unknown';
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
            <h1 className="text-4xl font-bold text-[#2D1B12] mb-2">Master Items & Kategori</h1>
            <p className="text-[#6B4423]">Kelola produk dan kategori</p>
          </div>
        </div>

        <Tabs defaultValue="items" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 glass-effect">
            <TabsTrigger value="items" data-testid="items-tab">Items</TabsTrigger>
            <TabsTrigger value="categories" data-testid="categories-tab">Kategori</TabsTrigger>
          </TabsList>

          <TabsContent value="items" className="space-y-6">
            <div className="flex justify-end">
              <Dialog open={dialogOpen} onOpenChange={(open) => {
                setDialogOpen(open);
                if (!open) resetItemForm();
              }}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white btn-hover" data-testid="add-item-button">
                    <Plus className="w-5 h-5 mr-2" />
                    Tambah Item
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass-effect border-none max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-[#2D1B12]">
                      {editMode ? 'Edit Item' : 'Tambah Item Baru'}
                    </DialogTitle>
                    <DialogDescription className="text-[#6B4423]">
                      Isi informasi Item di bawah ini
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleItemSubmit} className="space-y-4" data-testid="item-form">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="item-name">Nama Item</Label>
                        <Input
                          id="item-name"
                          data-testid="item-name-input"
                          value={itemFormData.name}
                          onChange={(e) => setItemFormData({ ...itemFormData, name: e.target.value })}
                          required
                          placeholder="Contoh: Ayam Goreng Original"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="category">Kategori</Label>
                        <select
                          id="category"
                          data-testid="item-category-select"
                          value={itemFormData.category_id}
                          onChange={(e) => setItemFormData({ ...itemFormData, category_id: e.target.value })}
                          className="w-full px-3 py-2 rounded-md border border-gray-300 focus:border-[#FF6B35] focus:outline-none focus:ring-1 focus:ring-[#FF6B35]"
                          required
                        >
                          <option value="">Pilih Kategori</option>
                          {categories.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="unit">Satuan</Label>
                        <Input
                          id="unit"
                          data-testid="item-unit-input"
                          value={itemFormData.unit}
                          onChange={(e) => setItemFormData({ ...itemFormData, unit: e.target.value })}
                          required
                          placeholder="pcs, kg, box"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="price">Harga (Rp)</Label>
                        <Input
                          id="price"
                          data-testid="item-price-input"
                          type="number"
                          value={itemFormData.base_price}
                          onChange={(e) => setItemFormData({ ...itemFormData, base_price: e.target.value })}
                          required
                          placeholder="15000"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="min-stock">Min. Stok</Label>
                        <Input
                          id="min-stock"
                          data-testid="item-min-stock-input"
                          type="number"
                          value={itemFormData.min_stock}
                          onChange={(e) => setItemFormData({ ...itemFormData, min_stock: e.target.value })}
                          required
                          placeholder="10"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Deskripsi</Label>
                      <Input
                        id="description"
                        data-testid="item-description-input"
                        value={itemFormData.description}
                        onChange={(e) => setItemFormData({ ...itemFormData, description: e.target.value })}
                        required
                        placeholder="Deskripsi produk"
                      />
                    </div>
                    <Button type="submit" data-testid="item-submit-button" className="w-full bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white">
                      {editMode ? 'Update' : 'Tambah'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="items-grid">
              {items.map((item) => (
                <Card key={item.id} className="card-hover glass-effect border-none shadow-lg">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FF6B35] to-[#FF9B66] flex items-center justify-center">
                          <Package className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-lg font-bold text-[#2D1B12]">{item.name}</CardTitle>
                          <span className="inline-block mt-1 px-2 py-1 rounded-lg text-xs font-medium bg-[#DBEAFE] text-[#1E40AF]">
                            {getCategoryName(item.category_id)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 mb-4">
                      <p className="text-sm text-[#6B4423]">
                        <span className="font-medium">Harga:</span> Rp {item.base_price.toLocaleString('id-ID')}
                      </p>
                      <p className="text-sm text-[#6B4423]">
                        <span className="font-medium">Satuan:</span> {item.unit}
                      </p>
                      <p className="text-sm text-[#6B4423]">
                        <span className="font-medium">Min. Stok:</span> {item.min_stock}
                      </p>
                      <p className="text-sm text-[#6B4423]">{item.description}</p>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        onClick={() => handleEdit(item)}
                        data-testid={`edit-item-${item.id}`}
                        variant="outline"
                        className="flex-1 border-[#FF6B35] text-[#FF6B35] hover:bg-[#FF6B35] hover:text-white"
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Edit
                      </Button>
                      <Button
                        onClick={() => handleDeleteItem(item.id)}
                        data-testid={`delete-item-${item.id}`}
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

            {items.length === 0 && (
              <Card className="glass-effect border-none shadow-lg">
                <CardContent className="py-16 text-center">
                  <Package className="w-16 h-16 mx-auto mb-4 text-[#FFB380]" />
                  <h3 className="text-xl font-semibold text-[#2D1B12] mb-2">Belum ada Item</h3>
                  <p className="text-[#6B4423]">Klik tombol Tambah Item untuk mulai menambahkan data</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="categories" className="space-y-6">
            <div className="flex justify-end">
              <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white btn-hover" data-testid="add-category-button">
                    <Plus className="w-5 h-5 mr-2" />
                    Tambah Kategori
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass-effect border-none">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-[#2D1B12]">Tambah Kategori Baru</DialogTitle>
                    <DialogDescription className="text-[#6B4423]">
                      Isi informasi Kategori di bawah ini
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCategorySubmit} className="space-y-4" data-testid="category-form">
                    <div className="space-y-2">
                      <Label htmlFor="cat-name">Nama Kategori</Label>
                      <Input
                        id="cat-name"
                        data-testid="category-name-input"
                        value={catFormData.name}
                        onChange={(e) => setCatFormData({ ...catFormData, name: e.target.value })}
                        required
                        placeholder="Contoh: Ayam Goreng"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cat-desc">Deskripsi</Label>
                      <Input
                        id="cat-desc"
                        data-testid="category-description-input"
                        value={catFormData.description}
                        onChange={(e) => setCatFormData({ ...catFormData, description: e.target.value })}
                        required
                        placeholder="Deskripsi kategori"
                      />
                    </div>
                    <Button type="submit" data-testid="category-submit-button" className="w-full bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] hover:from-[#FF5722] hover:to-[#FF6B35] text-white">
                      Tambah
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" data-testid="categories-grid">
              {categories.map((cat) => (
                <Card key={cat.id} className="card-hover glass-effect border-none shadow-lg">
                  <CardHeader>
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FFB74D] to-[#FFA726] flex items-center justify-center">
                        <Folder className="w-6 h-6 text-white" />
                      </div>
                      <CardTitle className="text-lg font-bold text-[#2D1B12]">{cat.name}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-[#6B4423] mb-4">{cat.description}</p>
                    <Button
                      onClick={() => handleDeleteCategory(cat.id)}
                      data-testid={`delete-category-${cat.id}`}
                      variant="outline"
                      className="w-full border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Hapus
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>

            {categories.length === 0 && (
              <Card className="glass-effect border-none shadow-lg">
                <CardContent className="py-16 text-center">
                  <Folder className="w-16 h-16 mx-auto mb-4 text-[#FFB380]" />
                  <h3 className="text-xl font-semibold text-[#2D1B12] mb-2">Belum ada Kategori</h3>
                  <p className="text-[#6B4423]">Klik tombol Tambah Kategori untuk mulai menambahkan data</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default MasterItems;
