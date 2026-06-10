import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Upload, User, Shirt, Check, Loader2, Download, RefreshCw } from 'lucide-react'
import api from '../services/api'
import type { Fabric, CustomerSession, Generation, GarmentType } from '../types'

const GARMENTS: { value: GarmentType; label: string; desc: string }[] = [
  { value: 'shirt', label: 'Shirt', desc: 'Formal / casual shirt' },
  { value: 'suit', label: 'Suit', desc: '2-piece or 3-piece suit' },
  { value: 'kurta', label: 'Kurta', desc: 'Traditional kurta' },
]

type Step = 1 | 2 | 3 | 4 | 5

export default function NewVisualizationPage() {
  const qc = useQueryClient()
  const [step, setStep] = useState<Step>(1)

  // Step 1 — Customer session
  const [customerName, setCustomerName] = useState('')
  const [customerMobile, setCustomerMobile] = useState('')
  const [sessionId, setSessionId] = useState<number | null>(null)

  // Step 2 — Fabric
  const [selectedFabric, setSelectedFabric] = useState<Fabric | null>(null)

  // Step 3 — Customer image
  const [customerImageFile, setCustomerImageFile] = useState<File | null>(null)
  const [customerImagePreview, setCustomerImagePreview] = useState<string | null>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)

  // Step 4 — Garment type
  const [garmentType, setGarmentType] = useState<GarmentType>('shirt')

  // Step 5 — Result
  const [generationId, setGenerationId] = useState<number | null>(null)
  const [result, setResult] = useState<Generation | null>(null)

  const { data: fabrics } = useQuery<Fabric[]>({
    queryKey: ['fabrics'],
    queryFn: () => api.get('/fabrics').then((r) => r.data),
    enabled: step >= 2,
  })

  // Poll generation status until completed/failed
  const { data: polledGen } = useQuery<Generation>({
    queryKey: ['generation', generationId],
    queryFn: () => api.get(`/generations/${generationId}`).then((r) => r.data),
    enabled: !!generationId && result?.status !== 'completed' && result?.status !== 'failed',
    refetchInterval: 2000,
  })

  useEffect(() => {
    if (polledGen) {
      setResult(polledGen)
      if (polledGen.status === 'completed' || polledGen.status === 'failed') {
        qc.invalidateQueries({ queryKey: ['generations'] })
      }
    }
  }, [polledGen, qc])

  const createSessionMutation = useMutation({
    mutationFn: () =>
      api.post('/sessions', { customer_name: customerName, customer_mobile: customerMobile }).then((r) => r.data),
    onSuccess: (session: CustomerSession) => {
      setSessionId(session.id)
      setStep(2)
    },
    onError: () => toast.error('Failed to create session'),
  })

  const generateMutation = useMutation({
    mutationFn: async () => {
      if (!customerImageFile || !selectedFabric || !sessionId) throw new Error('Missing data')
      const fd = new FormData()
      fd.append('fabric_id', String(selectedFabric.id))
      fd.append('customer_session_id', String(sessionId))
      fd.append('garment_type', garmentType)
      fd.append('customer_image', customerImageFile)
      return api.post('/generations', fd).then((r) => r.data)
    },
    onSuccess: (gen: Generation) => {
      setGenerationId(gen.id)
      setResult(gen)
      setStep(5)
    },
    onError: () => toast.error('Generation failed. Please try again.'),
  })

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setCustomerImageFile(f)
    setCustomerImagePreview(URL.createObjectURL(f))
  }

  function reset() {
    setStep(1); setCustomerName(''); setCustomerMobile(''); setSessionId(null)
    setSelectedFabric(null); setCustomerImageFile(null); setCustomerImagePreview(null)
    setGarmentType('shirt'); setGenerationId(null); setResult(null)
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900">New Visualization</h2>
        <p className="text-sm text-gray-500">Generate a garment try-on for a customer</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2 mb-8">
        {([1, 2, 3, 4, 5] as Step[]).map((s, idx) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                step > s ? 'bg-green-500 text-white' : step === s ? 'bg-brand-500 text-white' : 'bg-gray-200 text-gray-500'
              }`}
            >
              {step > s ? <Check size={12} /> : s}
            </div>
            {idx < 4 && <div className={`h-0.5 w-8 ${step > s ? 'bg-green-400' : 'bg-gray-200'}`} />}
          </div>
        ))}
        <div className="ml-3 text-xs text-gray-500">
          {['Customer', 'Fabric', 'Photo', 'Garment', 'Result'][step - 1]}
        </div>
      </div>

      {/* Step 1 — Customer session */}
      {step === 1 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 bg-brand-50 rounded-lg flex items-center justify-center">
              <User size={16} className="text-brand-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Customer Details</h3>
              <p className="text-xs text-gray-400">No account needed</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name</label>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="Full name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
              <input
                value={customerMobile}
                onChange={(e) => setCustomerMobile(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="+91 98765 43210"
              />
            </div>
            <button
              onClick={() => createSessionMutation.mutate()}
              disabled={!customerName || !customerMobile || createSessionMutation.isPending}
              className="w-full py-2.5 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50"
            >
              {createSessionMutation.isPending ? 'Creating…' : 'Continue'}
            </button>
          </div>
        </div>
      )}

      {/* Step 2 — Select fabric */}
      {step === 2 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Select a Fabric</h3>
          {!fabrics?.length ? (
            <p className="text-sm text-gray-400 text-center py-8">No fabrics in catalog. Upload some first.</p>
          ) : (
            <div className="grid grid-cols-3 gap-3 max-h-72 overflow-y-auto pr-1">
              {fabrics.map((fabric) => (
                <button
                  key={fabric.id}
                  onClick={() => setSelectedFabric(fabric)}
                  className={`rounded-xl border-2 overflow-hidden transition-all text-left ${
                    selectedFabric?.id === fabric.id ? 'border-brand-500' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <img
                    src={`/uploads/${fabric.image_path}`}
                    alt={fabric.name}
                    className="w-full aspect-square object-cover"
                  />
                  <div className="p-2">
                    <p className="text-xs font-medium text-gray-800 truncate">{fabric.name}</p>
                    <p className="text-xs text-gray-400 capitalize">{fabric.category}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-3 mt-5">
            <button onClick={() => setStep(1)} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              disabled={!selectedFabric}
              className="flex-1 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Step 3 — Customer image */}
      {step === 3 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-2">Customer Photo</h3>
          <p className="text-sm text-gray-500 mb-4">
            Upload a full-body, front-facing photo with good lighting.
          </p>
          <div
            onClick={() => imageInputRef.current?.click()}
            className="border-2 border-dashed border-gray-300 rounded-xl p-6 cursor-pointer hover:border-brand-400 transition-colors text-center"
          >
            {customerImagePreview ? (
              <img src={customerImagePreview} alt="customer" className="mx-auto max-h-64 rounded-lg object-contain" />
            ) : (
              <>
                <Upload size={32} className="mx-auto text-gray-300 mb-3" />
                <p className="text-sm text-gray-500">Click to upload customer photo</p>
                <p className="text-xs text-gray-400 mt-1">Full body · front facing · good lighting</p>
              </>
            )}
          </div>
          <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
          <div className="flex gap-3 mt-5">
            <button onClick={() => setStep(2)} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Back</button>
            <button
              onClick={() => setStep(4)}
              disabled={!customerImageFile}
              className="flex-1 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50"
            >Continue</button>
          </div>
        </div>
      )}

      {/* Step 4 — Garment type */}
      {step === 4 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Select Garment Type</h3>
          <div className="space-y-3 mb-6">
            {GARMENTS.map((g) => (
              <button
                key={g.value}
                onClick={() => setGarmentType(g.value)}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                  garmentType === g.value ? 'border-brand-500 bg-brand-50' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Shirt size={20} className={garmentType === g.value ? 'text-brand-600' : 'text-gray-400'} />
                <div>
                  <p className="font-medium text-gray-800">{g.label}</p>
                  <p className="text-xs text-gray-500">{g.desc}</p>
                </div>
                {garmentType === g.value && <Check size={16} className="ml-auto text-brand-600" />}
              </button>
            ))}
          </div>

          {/* Summary */}
          <div className="bg-gray-50 rounded-xl p-4 mb-5 text-sm space-y-1">
            <p className="text-gray-500"><span className="font-medium text-gray-700">Customer:</span> {customerName}</p>
            <p className="text-gray-500"><span className="font-medium text-gray-700">Fabric:</span> {selectedFabric?.name}</p>
            <p className="text-gray-500"><span className="font-medium text-gray-700">Garment:</span> {garmentType}</p>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(3)} className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Back</button>
            <button
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
              className="flex-1 py-2.5 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {generateMutation.isPending ? <><Loader2 size={14} className="animate-spin" /> Submitting…</> : 'Generate Visualization'}
            </button>
          </div>
        </div>
      )}

      {/* Step 5 — Result */}
      {step === 5 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Generated Visualization</h3>

          {result?.status === 'completed' && result.generated_image ? (
            <div>
              <img
                src={`/uploads/${result.generated_image}`}
                alt="Generated garment visualization"
                className="w-full rounded-xl border border-gray-200 mb-4 max-h-[500px] object-contain"
              />
              <div className="flex gap-3">
                <a
                  href={`/uploads/${result.generated_image}`}
                  download
                  className="flex-1 py-2.5 flex items-center justify-center gap-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                >
                  <Download size={14} /> Download
                </a>
                <button
                  onClick={reset}
                  className="flex-1 py-2.5 flex items-center justify-center gap-2 bg-brand-500 text-white rounded-lg text-sm font-medium hover:bg-brand-600"
                >
                  <RefreshCw size={14} /> New Visualization
                </button>
              </div>
            </div>
          ) : result?.status === 'failed' ? (
            <div className="text-center py-8">
              <p className="text-red-500 mb-4">Generation failed. Please try again.</p>
              <button onClick={() => setStep(4)} className="px-4 py-2 bg-brand-500 text-white rounded-lg text-sm">Retry</button>
            </div>
          ) : (
            <div className="text-center py-12">
              <Loader2 size={32} className="mx-auto text-brand-500 animate-spin mb-4" />
              <p className="text-gray-600 font-medium">Generating visualization…</p>
              <p className="text-sm text-gray-400 mt-1 capitalize">Status: {result?.status}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
