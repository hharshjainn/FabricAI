import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Upload, Trash2, Plus, X } from 'lucide-react'
import api from '../services/api'
import type { Fabric } from '../types'

const CATEGORIES = ['shirting', 'suiting', 'kurta', 'pyjama', 'ethnic', 'premium', 'seasonal', 'other']

export default function FabricPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('shirting')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const { data: fabrics, isLoading } = useQuery<Fabric[]>({
    queryKey: ['fabrics'],
    queryFn: () => api.get('/fabrics').then((r) => r.data),
  })

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('No file selected')
      const fd = new FormData()
      fd.append('name', name)
      fd.append('category', category)
      fd.append('file', file)
      return api.post('/fabrics', fd)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fabrics'] })
      toast.success('Fabric uploaded')
      resetForm()
    },
    onError: () => toast.error('Upload failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/fabrics/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['fabrics'] }); toast.success('Deleted') },
    onError: () => toast.error('Delete failed'),
  })

  function resetForm() {
    setName(''); setCategory('shirting'); setFile(null); setPreview(null); setShowForm(false)
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Fabric Catalog</h2>
          <p className="text-sm text-gray-500">{fabrics?.length ?? 0} fabrics</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 transition-colors"
        >
          <Plus size={14} /> Upload Fabric
        </button>
      </div>

      {/* Upload form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold text-gray-900">Upload New Fabric</h3>
              <button onClick={resetForm}><X size={18} className="text-gray-500" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fabric Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="e.g. Royal Blue Cotton"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fabric Image</label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 rounded-xl p-6 cursor-pointer hover:border-brand-400 transition-colors text-center"
                >
                  {preview ? (
                    <img src={preview} alt="preview" className="mx-auto max-h-32 rounded-lg object-contain" />
                  ) : (
                    <>
                      <Upload size={24} className="mx-auto text-gray-400 mb-2" />
                      <p className="text-sm text-gray-500">Click to upload image</p>
                      <p className="text-xs text-gray-400">JPEG, PNG, WebP</p>
                    </>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={resetForm} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
                  Cancel
                </button>
                <button
                  onClick={() => uploadMutation.mutate()}
                  disabled={!name || !file || uploadMutation.isPending}
                  className="flex-1 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50"
                >
                  {uploadMutation.isPending ? 'Uploading…' : 'Upload'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fabric grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-gray-100 rounded-xl aspect-square animate-pulse" />
          ))}
        </div>
      ) : fabrics?.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Upload size={32} className="mx-auto mb-3 opacity-40" />
          <p>No fabrics yet. Upload your first fabric to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {fabrics?.map((fabric) => (
            <div key={fabric.id} className="group bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="aspect-square relative overflow-hidden bg-gray-50">
                <img
                  src={`/uploads/${fabric.image_path}`}
                  alt={fabric.name}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => deleteMutation.mutate(fabric.id)}
                  className="absolute top-2 right-2 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50"
                >
                  <Trash2 size={12} className="text-red-500" />
                </button>
              </div>
              <div className="p-3">
                <p className="text-sm font-medium text-gray-800 truncate">{fabric.name}</p>
                <p className="text-xs text-gray-400 capitalize">{fabric.category}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
