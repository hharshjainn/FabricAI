import { useQuery } from '@tanstack/react-query'
import { Clock, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import api from '../services/api'
import type { Generation } from '../types'

export default function HistoryPage() {
  const { data: generations, isLoading } = useQuery<Generation[]>({
    queryKey: ['generations'],
    queryFn: () => api.get('/generations').then((r) => r.data),
  })

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Generation History</h2>
        <p className="text-sm text-gray-500">{generations?.length ?? 0} total</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-gray-400" />
        </div>
      ) : !generations?.length ? (
        <div className="text-center py-20 text-gray-400">
          <Clock size={32} className="mx-auto mb-3 opacity-40" />
          <p>No generations yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {generations.map((gen) => (
            <GenerationCard key={gen.id} gen={gen} />
          ))}
        </div>
      )}
    </div>
  )
}

function GenerationCard({ gen }: { gen: Generation }) {
  const statusIcon = {
    pending: <Clock size={14} className="text-yellow-500" />,
    processing: <Loader2 size={14} className="text-blue-500 animate-spin" />,
    completed: <CheckCircle2 size={14} className="text-green-500" />,
    failed: <AlertCircle size={14} className="text-red-500" />,
  }[gen.status]

  return (
    <div className="bg-white rounded-xl border border-gray-200 flex overflow-hidden">
      {/* Input images */}
      <div className="flex gap-1 p-3 shrink-0">
        <img
          src={`/uploads/${gen.input_customer_image}`}
          alt="customer"
          className="w-16 h-20 object-cover rounded-lg border border-gray-200"
        />
        {gen.fabric && (
          <img
            src={`/uploads/${gen.fabric.image_path}`}
            alt="fabric"
            className="w-16 h-20 object-cover rounded-lg border border-gray-200"
          />
        )}
      </div>

      {/* Arrow */}
      <div className="flex items-center px-2 text-gray-300 text-lg font-light shrink-0">→</div>

      {/* Generated image */}
      <div className="flex items-center p-3 shrink-0">
        {gen.generated_image ? (
          <img
            src={`/uploads/${gen.generated_image}`}
            alt="generated"
            className="w-16 h-20 object-cover rounded-lg border border-gray-200"
          />
        ) : (
          <div className="w-16 h-20 rounded-lg bg-gray-100 flex items-center justify-center">
            <Loader2 size={14} className="text-gray-300 animate-spin" />
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex-1 p-4 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium text-gray-800">
              {gen.customer_session?.customer_name ?? 'Customer'}
            </p>
            <p className="text-xs text-gray-400">{gen.customer_session?.customer_mobile}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {statusIcon}
            <span className="text-xs text-gray-500 capitalize">{gen.status}</span>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full capitalize">
            {gen.garment_type}
          </span>
          {gen.fabric && (
            <span className="text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full">
              {gen.fabric.name}
            </span>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between">
          <p className="text-xs text-gray-400">{new Date(gen.created_at).toLocaleString()}</p>
          {gen.generated_image && (
            <a
              href={`/uploads/${gen.generated_image}`}
              download
              className="text-xs text-brand-600 hover:underline"
            >
              Download
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
